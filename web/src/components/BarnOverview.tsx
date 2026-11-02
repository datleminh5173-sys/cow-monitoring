import React, { useState, useEffect, useRef } from 'react';
import {
  Video,
  Compass, 
  Edit3, 
  Check, 
  Volume2, 
  VolumeX,
  ZoomIn,
  ZoomOut,
  Crosshair,
  ArrowRight,
  Activity,
  AlertTriangle,
  Stethoscope,
  HeartPulse,
  Maximize2,
  Play,
  Pause,
  Sliders,
  Settings,
  Sparkles,
  Layers,
  Box,
  Bone,
  ShieldCheck,
  Tag,
  Power,
  Eye,
  EyeOff
} from 'lucide-react';
import Barn3dWalkthroughModal from './Barn3dWalkthroughModal';
import AiVisionSettingsModal from './AiVisionSettingsModal';
import {
  AiVisionConfig,
  AiVideoSourceKey,
  getStoredAiVisionConfig,
  saveStoredAiVisionConfig,
  AI_VISION_CONFIG_UPDATE_EVENT
} from '../lib/settingsStore';
import {
  CameraDef,
  BarnType,
  getStoredCameras,
  getStoredBarnNames,
  saveStoredBarnNames,
  CAMERA_UPDATE_EVENT
} from '../lib/cameraStore';
import {
  BarnZone,
  HOUSING_BARN_ZONES,
  MILKING_BARN_ZONES
} from '../data/barnZonesData';
import {
  DetectedCow,
  getCowsForCamera
} from '../data/cowDetectionsData';
import {
  realAiService,
  RealAiCowDetection,
  RealAiSystemInfo
} from '../lib/realAiService';

// Vị trí cố định tối ưu chống chồng đè tuyệt đối cho thẻ cảnh báo bò bệnh tại chuồng vắt
const MILKING_ALERT_BADGE_POS: Record<string, { x: number; y: number }> = {
  'm-cam-1': { x: 230, y: 180 },
  'm-cam-2': { x: 575, y: 238 },
  'm-cam-3': { x: 795, y: 250 }, // Góc phần tư Tây Nam (dưới trạm PREP, tránh tâm hố)
  'm-cam-4': { x: 1015, y: 115 }, // Góc phần tư Đông Bắc (buồng 36-42, cách xa tâm hố và xà giữa)
  'm-cam-5': { x: 1280, y: 285 }, // Lòng sàn hành lang (dưới hố nhúng móng 50px)
  'm-cam-6': { x: 1220, y: 130 }  // Đáy phân khu khám (không che chữ bên trong ô khám)
};

interface CowKeypoint {
  id: string;
  name: string;
  x: number;
  y: number;
  isAlert?: boolean;
}

interface CowSkeletonData {
  keypoints: CowKeypoint[];
  bones: [number, number][];
}

const computeCowSkeleton = (cow: DetectedCow | any): CowSkeletonData => {
  if (cow.keypoints && Array.isArray(cow.keypoints) && cow.keypoints.length >= 14) {
    const bones: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
      [4, 9], [9, 10],
      [4, 11], [11, 12],
      [6, 13], [13, 14],
      [7, 15], [15, 16], [16, 17]
    ];
    return {
      keypoints: cow.keypoints.map((kp: any, idx: number) => ({
        id: kp.id || `kp-${idx}`,
        name: kp.name || `Khớp ${idx}`,
        x: kp.x,
        y: kp.y,
        isAlert: kp.isAlert || (cow.severity === 'critical' && (idx === 5 || idx === 16 || idx === 17))
      })),
      bones
    };
  }

  const { x, y, w, h } = cow.boxCoords;
  const isLame = cow.conditionType === 'lameness';
  const isCritLame = isLame && cow.severity === 'critical';
  const spineArchY = isCritLame ? y + h * 0.20 : y + h * 0.27;

  const keypoints: CowKeypoint[] = [
    { id: 'kp-0', name: 'Mũi', x: x + w * 0.12, y: y + h * 0.44 },
    { id: 'kp-1', name: 'Trán', x: x + w * 0.18, y: y + h * 0.35 },
    { id: 'kp-2', name: 'Tai', x: x + w * 0.22, y: y + h * 0.28 },
    { id: 'kp-3', name: 'Cổ', x: x + w * 0.28, y: y + h * 0.33 },
    { id: 'kp-4', name: 'Vai', x: x + w * 0.40, y: y + h * 0.27 },
    { id: 'kp-5', name: 'Sống Lưng', x: x + w * 0.58, y: spineArchY, isAlert: isCritLame },
    { id: 'kp-6', name: 'Hông', x: x + w * 0.74, y: y + h * 0.28 },
    { id: 'kp-7', name: 'Mông', x: x + w * 0.86, y: y + h * 0.31 },
    { id: 'kp-8', name: 'Đuôi', x: x + w * 0.92, y: y + h * 0.45 },
    { id: 'kp-9', name: 'Gối T.Trái', x: x + w * 0.39, y: y + h * 0.62 },
    { id: 'kp-10', name: 'Móng T.Trái', x: x + w * 0.38, y: y + h * 0.96 },
    { id: 'kp-11', name: 'Gối T.Phải', x: x + w * 0.46, y: y + h * 0.64 },
    { id: 'kp-12', name: 'Móng T.Phải', x: x + w * 0.45, y: y + h * 0.96 },
    { id: 'kp-13', name: 'Gối S.Trái', x: x + w * 0.78, y: y + h * 0.60 },
    { id: 'kp-14', name: 'Móng S.Trái', x: x + w * 0.79, y: y + h * 0.96 },
    { id: 'kp-15', name: 'Háng S.Phải', x: x + w * 0.85, y: y + h * 0.46 },
    { id: 'kp-16', name: 'Gót S.Phải', x: x + w * 0.87, y: y + h * 0.70, isAlert: isCritLame },
    { id: 'kp-17', name: 'Móng S.Phải', x: x + w * 0.88, y: isCritLame ? y + h * 0.88 : y + h * 0.96, isAlert: isCritLame },
  ];

  const bones: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
    [4, 9], [9, 10],
    [4, 11], [11, 12],
    [6, 13], [13, 14],
    [7, 15], [15, 16], [16, 17]
  ];

  return { keypoints, bones };
};

interface BarnOverviewProps {
  initialType?: BarnType;
  lockType?: boolean;
  theme?: 'dark' | 'light';
}

export default function BarnOverview({ initialType = 'housing', lockType = false, theme = 'dark' }: BarnOverviewProps) {
  const isLight = theme === 'light';
  // Tab state: 'housing' (Chuồng nuôi 166m x 33.3m) | 'milking' (Chuồng vắt sữa Rotary)
  const [barnType, setBarnType] = useState<BarnType>(() => {
    if (lockType) return initialType;
    const urlTab = new URLSearchParams(window.location.search).get('tab');
    if (urlTab === 'milking') return 'milking';
    if (urlTab === 'housing') return 'housing';
    return initialType;
  });

  useEffect(() => {
    if (initialType && (lockType || initialType !== barnType)) {
      setBarnType(initialType);
      const stored = getStoredCameras();
      const nextCams = stored.filter(c => c.barnType === initialType);
      const targetCam = initialType === 'milking'
        ? (nextCams.find(c => c.id === 'm-cam-1' || c.code === 'CAM V-01') || nextCams[0])
        : (nextCams.find(c => c.id === 'h-cam-05') || nextCams[0]);
      if (targetCam) {
        setSelectedCam(targetCam);
        const cows = getCowsForCamera(targetCam.id, targetCam.code);
        if (cows.length > 0) {
          const priority = cows.find(c => c.severity === 'critical') || cows.find(c => c.severity === 'warning') || cows[0];
          setSelectedCowId(priority.id);
        }
      }
    }
  }, [initialType, lockType]);

  // Hovered zone state for 3D glass elevation effect
  const [hoveredZone, setHoveredZone] = useState<BarnZone | null>(null);
  const [show3dModal, setShow3dModal] = useState<boolean>(false);
  const [showAiSettingsModal, setShowAiSettingsModal] = useState<boolean>(false);
  const [aiConfig, setAiConfig] = useState<AiVisionConfig>(() => getStoredAiVisionConfig());

  useEffect(() => {
    const handleCfgUpdate = (e: any) => {
      if (e.detail) setAiConfig(e.detail);
    };
    window.addEventListener(AI_VISION_CONFIG_UPDATE_EVENT, handleCfgUpdate);
    return () => window.removeEventListener(AI_VISION_CONFIG_UPDATE_EVENT, handleCfgUpdate);
  }, []);

  const currentBarnZones = barnType === 'housing' ? HOUSING_BARN_ZONES : MILKING_BARN_ZONES;

  // Zoom scale level for 166m CAD diagram (1x, 1.3x, 1.6x, 2x)
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Barn number selection ('01', '02', '03', '04', '05', '06')
  const [barnNumber, setBarnNumber] = useState<string>('01');

  // Barn names dictionary persisted in localStorage
  const [barnNames, setBarnNames] = useState<Record<string, string>>(() => getStoredBarnNames());

  // Inline rename states
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const currentKey = `${barnType}-${barnNumber}`;
  const currentBarnName = barnNames[currentKey] || (barnType === 'housing' ? `Chuồng Nuôi ${barnNumber} (166m x 33.3m)` : `Chuồng Vắt Sữa ${barnNumber}`);
  const [tempName, setTempName] = useState<string>(currentBarnName);

  // Active Camera selection: defaults to CAM 05 (housing) or CAM V-01 (milking)
  const [selectedCam, setSelectedCam] = useState<CameraDef>(() => {
    const stored = getStoredCameras();
    const effectiveType = lockType ? initialType : ((typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') as BarnType) || initialType);
    const camsForType = stored.filter(c => c.barnType === effectiveType);
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        try {
          const { camId } = JSON.parse(pending);
          const found = camsForType.find(c => c.id === camId || c.code === camId);
          if (found) return found;
        } catch (e) {}
      }
      const camId = new URLSearchParams(window.location.search).get('cam');
      if (camId) {
        const found = camsForType.find(c => c.id === camId || c.code === camId);
        if (found) return found;
      }
    }
    if (effectiveType === 'milking') {
      return camsForType.find(c => c.id === 'm-cam-1' || c.code === 'CAM V-01') || camsForType[0] || stored[0];
    }
    return camsForType.find(c => c.id === 'h-cam-05') || camsForType[0] || stored[0];
  });

  // Selected cow ID for AI Zoom & Tracking in Column 3
  const [selectedCowId, setSelectedCowId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        try {
          const { cowId } = JSON.parse(pending);
          if (cowId) return cowId;
        } catch (e) {}
      }
    }
    const effectiveType = lockType ? initialType : ((typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') as BarnType) || initialType);
    return effectiveType === 'milking' ? '71' : '30';
  });

  // Zoom & Playback state for AI Diagnostic Zoom View (Column 3)
  const [aiZoomLevel, setAiZoomLevel] = useState<number>(1.0);
  const [isAiAutoTrack, setIsAiAutoTrack] = useState<boolean>(true);
  const [aiVideoTime, setAiVideoTime] = useState<number>(0);
  const [isAiVideoPlaying, setIsAiVideoPlaying] = useState<boolean>(true);
  const aiVideoRef = useRef<HTMLVideoElement | null>(null);
  const mainCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStripRef = useRef<HTMLDivElement | null>(null);

  // Bật / Tắt AI theo từng camera (Mặc định: BẬT)
  const [camAiEnabledMap, setCamAiEnabledMap] = useState<Record<string, boolean>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('cam_ai_enabled_map');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return {};
  });

  // Bật/tắt bảng điều khiển thông số Live Tool
  const [showLiveToolPanel, setShowLiveToolPanel] = useState<boolean>(true);

  // Helper kiểm tra và bật/tắt AI cho cam
  const isCamAiActive = selectedCam ? camAiEnabledMap[selectedCam.id] !== false : true;

  const toggleCamAi = (camId: string) => {
    setCamAiEnabledMap(prev => {
      const nextVal = prev[camId] === false ? true : false;
      const updated = { ...prev, [camId]: nextVal };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('cam_ai_enabled_map', JSON.stringify(updated));
        } catch (e) {}
      }
      showActionToast(nextVal ? `✓ Đã BẬT phân tích AI cho ${selectedCam.code}` : `⚠️ Đã TẮT AI cho ${selectedCam.code} (Chuyển chế độ thường)`);
      return updated;
    });
  };

  const updateAiConfigParam = (partial: Partial<AiVisionConfig>, msg?: string) => {
    const updated: AiVisionConfig = { ...aiConfig, ...partial };
    setAiConfig(updated);
    saveStoredAiVisionConfig(updated);
    if (msg) showActionToast(msg);

    // Live sync parameters to PyTorch CUDA Inference Server (Port 8090)
    realAiService.updateConfig({
      mode: updated.mode,
      conf: updated.conf,
      iou_filter_thresh: updated.iou,
      layer_box: updated.layerBox,
      layer_skeleton: updated.layerSkeleton,
      layer_health: updated.layerHealth,
      layer_mask: updated.layerMask,
      turbo_mode: updated.turboMode,
    });
  };

  // Real AI Service State (RTX 5060 Ti CUDA 13.0 Live Inference Pipeline)
  const [isRealAiConnected, setIsRealAiConnected] = useState<boolean>(() => realAiService.getIsConnected());
  const [realSystemInfo, setRealSystemInfo] = useState<RealAiSystemInfo | null>(() => realAiService.getSystemInfo());
  const [realDetections, setRealDetections] = useState<RealAiCowDetection[]>(() => realAiService.getLatestDetections());

  useEffect(() => {
    const unsub = realAiService.subscribe(() => {
      setIsRealAiConnected(realAiService.getIsConnected());
      setRealSystemInfo(realAiService.getSystemInfo());
      setRealDetections(realAiService.getLatestDetections());
    });
    return unsub;
  }, []);

  // When camera changes, switch live video feed on Python server
  useEffect(() => {
    if (selectedCam) {
      realAiService.switchVideoSource(selectedCam.code);
    }
  }, [selectedCam?.code]);

  // Action toast state for vet dispatch and sorting gate
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showActionToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Hovered Camera (for FOV cone and orientation angle display on 2D diagram)
  const [hoveredCam, setHoveredCam] = useState<CameraDef | null>(null);

  // Toggle showing all 24 camera optical coverage footprints simultaneously
  const [showAllCoverage, setShowAllCoverage] = useState<boolean>(false);

  // Sound mute state for live video
  const [isMuted, setIsMuted] = useState<boolean>(true);

  // Cameras list loaded from shared store
  const [allCameras, setAllCameras] = useState<CameraDef[]>(() => getStoredCameras());

  const refreshCameras = () => {
    setAllCameras(getStoredCameras());
  };

  useEffect(() => {
    const handleUpdate = () => refreshCameras();
    window.addEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
  }, []);

  // Listen to camera jump events from Notifications Center & Overview Queue
  useEffect(() => {
    // Check if there was a pending jump from OverviewView
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        sessionStorage.removeItem('cow_pending_jump');
        try {
          const { camId, cowId, barnType: targetType } = JSON.parse(pending);
          if (targetType && targetType !== barnType && !lockType) {
            handleBarnTypeChange(targetType);
          }
          if (camId) {
            const found = allCameras.find(c => c.id === camId || c.code === camId);
            if (found) {
              if (found.barnNumber && found.barnNumber !== barnNumber) {
                setBarnNumber(found.barnNumber);
              }
              setSelectedCam(found);
              if (cowId) setSelectedCowId(cowId);
            }
          }
        } catch (e) {}
      }
    }

    const handleSelectCamEvent = (e: any) => {
      const { camId, cowId, barnType: targetType } = e.detail || {};
      if (targetType && targetType !== barnType && !lockType) {
        handleBarnTypeChange(targetType);
      }
      if (camId) {
        const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const found = allCameras.find(c => 
          c.id === camId || 
          c.code === camId || 
          norm(c.id) === norm(camId) || 
          norm(c.code) === norm(camId)
        );
        if (found) {
          if (found.barnNumber && found.barnNumber !== barnNumber) {
            setBarnNumber(found.barnNumber);
          }
          setSelectedCam(found);
          if (cowId) setSelectedCowId(cowId);
        }
      }
    };
    window.addEventListener('cow_select_camera', handleSelectCamEvent);
    return () => window.removeEventListener('cow_select_camera', handleSelectCamEvent);
  }, [allCameras, barnType, barnNumber]);

  // Filter cameras according to current barn type and barn number
  // If no custom camera matches the specific barn number, fall back to matching barnType
  const barnCameras = allCameras.filter(c => c.barnType === barnType && c.barnNumber === barnNumber);
  const activeCameras = barnCameras.length > 0 ? barnCameras : allCameras.filter(c => c.barnType === barnType);

  const handleSaveName = () => {
    if (tempName.trim()) {
      const updated = { ...barnNames, [currentKey]: tempName.trim() };
      setBarnNames(updated);
      saveStoredBarnNames(updated);
    }
    setIsEditingName(false);
  };

  // Keep selectedCam valid when barnCameras / activeCameras update
  useEffect(() => {
    if (!activeCameras.some(c => c.id === selectedCam.id)) {
      const nextCam = barnType === 'milking'
        ? (activeCameras.find(c => c.id === 'm-cam-1' || c.code === 'CAM V-01') || activeCameras[0])
        : (activeCameras.find(c => c.id === 'h-cam-05') || activeCameras[0]);
      if (nextCam) setSelectedCam(nextCam);
    }
  }, [activeCameras, selectedCam.id, barnType]);

  // Keep selectedCowId updated when selectedCam changes
  useEffect(() => {
    if (selectedCam) {
      const cows = getCowsForCamera(selectedCam.id, selectedCam.code);
      if (cows.length > 0) {
        if (!cows.some(c => c.id === selectedCowId)) {
          const priority = cows.find(c => c.severity === 'critical') || cows.find(c => c.severity === 'warning') || cows[0];
          setSelectedCowId(priority.id);
        }
      }
    }
  }, [selectedCam.id]);

  // Handle video source switch from AI Vision Config
  useEffect(() => {
    if (lockType) return; // CRITICAL: NEVER override locked barnType!
    if (!aiConfig?.videoSource) return;
    const targetMap: Record<string, { camId: string; type: BarnType }> = {
      cbvd100_housing: { camId: 'h-cam-05', type: 'housing' },
      cbvd700_milking: { camId: 'm-cam-1', type: 'milking' },
      cbvd800_feedline: { camId: 'h-cam-07', type: 'housing' },
      cow_4in1_real: { camId: 'm-cam-5', type: 'milking' },
      cow_detect_1792: { camId: 'h-cam-05', type: 'housing' }
    };
    const target = targetMap[aiConfig.videoSource];
    if (target && target.type === barnType) {
      const cam = allCameras.find(c => c.id === target.camId);
      if (cam) {
        setSelectedCam(cam);
        const cows = getCowsForCamera(cam.id, cam.code);
        if (cows.length > 0) {
          const priority = cows.find(c => c.severity === 'critical') || cows.find(c => c.severity === 'warning') || cows[0];
          setSelectedCowId(priority.id);
        }
      }
    }
  }, [aiConfig.videoSource, lockType, barnType]);

  const defaultCowsInCam = getCowsForCamera(selectedCam.id, selectedCam.code);
  const cowsInCam: (DetectedCow | any)[] = (isRealAiConnected && realDetections.length > 0)
    ? realDetections
    : defaultCowsInCam;
  const activeCow = (cowsInCam.find((c: any) => c.id === selectedCowId) || cowsInCam[0]) as any;

  const handleSelectCow = (cow: DetectedCow | any) => {
    setSelectedCowId(cow.id);
    if (aiVideoRef.current && cow.startTime !== undefined) {
      aiVideoRef.current.currentTime = cow.startTime;
    }
    if (aiZoomLevel > 1.0) {
      setAiZoomLevel(cow.zoomScale || 3.8);
    }
    setIsAiAutoTrack(true);
  };

  // Sync zoom and start time whenever activeCow changes
  useEffect(() => {
    if (activeCow) {
      if (aiVideoRef.current && activeCow.startTime !== undefined) {
        aiVideoRef.current.currentTime = activeCow.startTime;
      }
      if (aiZoomLevel > 1.0) {
        setAiZoomLevel(activeCow.zoomScale || 3.8);
      }
      setIsAiAutoTrack(true);
      if (aiVideoRef.current && aiVideoRef.current.paused) {
        aiVideoRef.current.play().catch(() => {});
        setIsAiVideoPlaying(true);
      }
    }
  }, [activeCow?.id]);

  const getFocalPosition = () => {
    if (!activeCow) return { x: 50, y: 50 };
    if (isAiAutoTrack && activeCow.trajectory && activeCow.trajectory.length > 0) {
      const t = aiVideoTime;
      const traj = activeCow.trajectory;
      for (let i = 0; i < traj.length - 1; i++) {
        if (t >= traj[i].t && t <= traj[i + 1].t) {
          const ratio = (t - traj[i].t) / (traj[i + 1].t - traj[i].t);
          return {
            x: traj[i].x + (traj[i + 1].x - traj[i].x) * ratio,
            y: traj[i].y + (traj[i + 1].y - traj[i].y) * ratio
          };
        }
      }
      if (t <= traj[0].t) return { x: traj[0].x, y: traj[0].y };
      return { x: traj[traj.length - 1].x, y: traj[traj.length - 1].y };
    }
    return {
      x: activeCow.boxCoords.x + activeCow.boxCoords.w / 2,
      y: activeCow.boxCoords.y + activeCow.boxCoords.h / 2
    };
  };

  // Chuyển thao tác lăn chuột dọc (Mouse Wheel) thành cuộn ngang cho thanh danh sách Camera
  useEffect(() => {
    const el = camStripRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * 1.5;
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  // Tự động cuộn mượt đưa Camera đang chọn vào giữa tầm nhìn
  useEffect(() => {
    if (camStripRef.current) {
      const activeBtn = camStripRef.current.querySelector<HTMLElement>('[data-selected="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [selectedCam.id]);

  const focal = getFocalPosition();

  const handleBarnTypeChange = (type: BarnType) => {
    if (lockType) return;
    setBarnType(type);
    const nextCams = allCameras.filter(c => c.barnType === type);
    const nextCam = type === 'milking'
      ? (nextCams.find(c => c.id === 'm-cam-1' || c.code === 'CAM V-01') || nextCams[0])
      : (nextCams.find(c => c.id === 'h-cam-05') || nextCams[0]);
    if (nextCam) setSelectedCam(nextCam);
    setHoveredCam(null);
    setHoveredZone(null);
    setIsEditingName(false);
    const newKey = `${type}-${barnNumber}`;
    setTempName(barnNames[newKey] || (type === 'housing' ? `Chuồng Nuôi ${barnNumber} (166m x 33.3m)` : `Chuồng Vắt Sữa ${barnNumber}`));
  };

  const handleBarnNumberChange = (num: string) => {
    setBarnNumber(num);
    const barnCams = allCameras.filter(c => c.barnType === barnType && c.barnNumber === num);
    const nextCam = barnCams[0] || activeCameras[0];
    if (nextCam) setSelectedCam(nextCam);
    setHoveredCam(null);
    setHoveredZone(null);
    setIsEditingName(false);
    const newKey = `${barnType}-${num}`;
    setTempName(barnNames[newKey] || (barnType === 'housing' ? `Chuồng Nuôi ${num} (166m x 33.3m)` : `Chuồng Vắt Sữa ${num}`));
  };

  // Helper to compute optical radius for radial gradient
  const getFovRadius = (cam: CameraDef) => {
    const rect = cam.installSpecs?.floorRect;
    if (!rect) return 380;
    return barnType === 'housing'
      ? Math.min(Math.max(rect.width, 360) * 0.95, 410)
      : Math.min(Math.max(rect.width, rect.height) * 0.75, 260);
  };

  // Helper to compute exact clipped 2D optical frustum matching camera angle and FOV
  const getClippedFrustumPath = (cam: CameraDef) => {
    const { x: cx, y: cy, dirAngle, fovArc = 85 } = cam.pos2d;
    const rect = cam.installSpecs?.floorRect;

    // For Housing Barn corridors, use precision corridor boundary clipping
    if (barnType === 'housing' && rect) {
      const { x: rx, y: ry, width: rw, height: rh } = rect;

      if (dirAngle === 0) {
        const xHit = Math.min(rx + rw, cx + 48);
        return `M ${cx} ${cy} L ${xHit} ${ry} L ${rx + rw} ${ry} L ${rx + rw} ${ry + rh} L ${xHit} ${ry + rh} Z`;
      }
      if (dirAngle === 180) {
        const xHit = Math.max(rx, cx - 48);
        return `M ${cx} ${cy} L ${xHit} ${ry} L ${rx} ${ry} L ${rx} ${ry + rh} L ${xHit} ${ry + rh} Z`;
      }
      if (dirAngle === 90) {
        const yHit = Math.min(ry + rh, cy + 36);
        return `M ${cx} ${cy} L ${rx} ${yHit} L ${rx} ${ry + rh} L ${rx + rw} ${ry + rh} L ${rx + rw} ${yHit} Z`;
      }
      if (dirAngle === 270) {
        const yHit = Math.max(ry, cy - 36);
        return `M ${cx} ${cy} L ${rx} ${yHit} L ${rx} ${ry} L ${rx + rw} ${ry} L ${rx + rw} ${yHit} Z`;
      }
    }

    // For open spaces (Milking Barn / Rotary), render real optical fan frustum
    const halfFov = (fovArc / 2) * (Math.PI / 180);
    const centerRad = (dirAngle * Math.PI) / 180;
    const radius = rect ? Math.min(Math.max(rect.width, rect.height) * 0.75, 260) : 180;

    const a1 = centerRad - halfFov;
    const a2 = centerRad + halfFov;
    const x1 = cx + radius * Math.cos(a1);
    const y1 = cy + radius * Math.sin(a1);
    const x2 = cx + radius * Math.cos(a2);
    const y2 = cy + radius * Math.sin(a2);

    return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  };

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? "bg-[#f0f2f5] text-slate-900" : "bg-[#0a0a0a] text-white"} select-none overflow-hidden relative font-sans`}>
      
      {/* ============================================================== */}
      {/* 1. TOP BAR: 2 TABS + CHỌN SỐ CHUỒNG + ĐẶT/SỬA TÊN              */}
      {/* ============================================================== */}
      <div className={`px-4 py-2 ${isLight ? "bg-white border-b border-slate-200 text-slate-900" : "bg-[#0e0e0e] border-b border-white/[0.08] text-white"} flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        
        {/* Left: Status Header or 2 Tabs */}
        {!lockType ? (
          <div className="flex items-center gap-1.5 bg-[#141414] p-1 rounded-xl">
            <button
              onClick={() => setShow3dModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-200 hover:text-white flex items-center gap-1.5 shadow-xs"
              title="Khám phá chi tiết kiến trúc 3D & xem video thực tế chuồng"
            >
              <Video className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>3D & VIDEO THỰC TẾ</span>
            </button>

            <button
              onClick={() => setShowAiSettingsModal(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-xs ${
                isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm" : "border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-200 hover:text-white"
              }`}
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-400 animate-spin-slow" />
              <span>⚙️ TÙY CHỈNH AI ({aiConfig.mode === 'all_in_one' ? '4-IN-1' : aiConfig.mode.toUpperCase()})</span>
            </button>

            <button
              onClick={() => handleBarnTypeChange('housing')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                barnType === 'housing'
                  ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                  : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs hover:-translate-y-0.5'
              }`}
            >
              CHUỒNG NUÔI (166m × 33.3m)
            </button>

            <button
              onClick={() => handleBarnTypeChange('milking')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                barnType === 'milking'
                  ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                  : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs hover:-translate-y-0.5'
              }`}
            >
              CHUỒNG VẮT SỮA
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1.5 rounded-xl border flex items-center gap-2.5 ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#141414] border-white/[0.08] text-white"}`}>
              <span className={`w-2 h-2 rounded-full ${barnType === 'milking' ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span className={`text-xs font-mono font-bold tracking-wider uppercase ${isLight ? "text-slate-900" : "text-white"}`}>

                {barnType === 'housing'
                  ? 'CHUỒNG NUÔI BÒ SỮA (166M × 33.3M)'
                  : 'TRUNG TÂM VẮT SỮA · MÂM XOAY 72 CHỖ'}
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${isLight ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-white/[0.08] text-neutral-300"}`}>
                {barnType === 'housing' ? `${activeCameras.length} CAMERAS (4K PoE)` : '6 CAMERAS · DELAVAL / GEA'}
              </span>
            </div>

            <button
              onClick={() => setShowAiSettingsModal(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-xs ${
                isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm" : "border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-200 hover:text-white"
              }`}
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-400 animate-spin-slow" />
              <span>⚙️ TÙY CHỈNH AI ({aiConfig.mode === 'all_in_one' ? '4-IN-1' : aiConfig.mode.toUpperCase()})</span>
            </button>
          </div>
        )}

        {/* Center: Chọn chuồng số mấy + Đặt & Sửa tên chuồng */}
        <div className="flex items-center gap-3">
          {/* Barn number / Shift selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-neutral-400 font-mono">
              {barnType === 'housing' ? 'Dãy:' : 'Ca vắt:'}
            </span>
            <div className="flex items-center gap-1">
              {(barnType === 'housing' 
                ? ['01', '02', '03', '04', '05'] 
                : ['01', '02', '03']
              ).map((num) => (
                <button
                  key={num}
                  onClick={() => handleBarnNumberChange(num)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    barnNumber === num
                      ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-sm border border-emerald-600' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs hover:-translate-y-0.5' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs hover:-translate-y-0.5')
                  }`}
                >
                  {barnType === 'milking' 
                    ? (num === '01' ? 'Ca 1 (04:30)' : (num === '02' ? 'Ca 2 (11:30)' : 'Ca 3 (17:30)'))
                    : num}
                </button>
              ))}
            </div>
          </div>

          <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />

          {/* Sửa tên chuồng trực tiếp */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className={`px-2.5 py-1 rounded-lg text-xs border font-medium ${isLight ? "bg-white text-slate-900 border-slate-300 focus:ring-emerald-500" : "bg-[#181818] text-white border-0 focus:ring-white/40 shadow-inner"} focus:outline-none focus:ring-1 w-64`}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className={`px-2.5 py-1 ${isLight ? "bg-slate-900 hover:bg-slate-800 text-white shadow-sm" : "bg-[#242424] hover:bg-[#303030] text-white shadow-[0_3px_10px_rgba(0,0,0,0.6)]"} text-xs font-bold rounded-lg hover:-translate-y-0.5 cursor-pointer border-0 transition-all`}
                  title="Lưu tên"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className={`text-xs sm:text-sm font-bold tracking-wide ${isLight ? "text-slate-900" : "text-white"}`}>
                  {currentBarnName}
                </span>
                <button
                  onClick={() => {
                    setTempName(currentBarnName);
                    setIsEditingName(true);
                  }}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer border ${isLight ? "bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-200 shadow-xs" : "bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white border-0 shadow-[0_2px_6px_rgba(0,0,0,0.5)]"} hover:-translate-y-0.5`}
                  title="Sửa tên chuồng"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right status info */}
        <div className="hidden xl:flex items-center gap-3 text-xs font-mono text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{activeCameras.length} Camera AI phủ kín</span>
          </span>
          <span>·</span>
          <span>Kích thước: 166m × 33.3m</span>
          <span>·</span>
          <span>Sức khỏe đàn: 98.6%</span>
        </div>

      </div>

      {/* ============================================================== */}
      {/* 2. MAIN WORKSPACE: TOP 2D BARN + BOTTOM 3-COLUMN CONSOLE       */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col overflow-y-auto scrollbar-thin p-2.5 gap-2.5 min-h-0">
        
        {/* ========================================================== */}
        {/* KHỐI TRÊN: SƠ ĐỒ 2D KIẾN TRÚC TOÀN CẢNH (166M × 33.3M)      */}
        {/* ========================================================== */}
        <div className={`w-full shrink-0 ${isLight ? "bg-white border-slate-200" : "bg-[#0f1013] border-[#24252a]"} rounded-xl border shadow-lg flex flex-col overflow-hidden relative`}>
          
          {/* Thanh nút Phân Khu tối giản + Zoom controls */}
          <div className={`px-3 py-1.5 ${isLight ? "bg-slate-50 border-b border-slate-200 text-slate-800" : "bg-[#131418] border-b border-[#24252a] text-white"} flex items-center justify-between gap-2 overflow-x-auto scrollbar-thin shrink-0`}>
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              <span className="text-[10px] font-mono text-neutral-400 font-bold shrink-0 mr-1">
                PHÂN KHU:
              </span>
              {currentBarnZones.map((zone) => {
                const isHovered = hoveredZone?.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    onMouseEnter={() => setHoveredZone(zone)}
                    onMouseLeave={() => setHoveredZone(null)}
                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-sm' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                    }`}
                  >
                    <span>{zone.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Điều khiển Zoom & Lưới phủ sóng tối giản */}
            {barnType === 'housing' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShow3dModal(true)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs border ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm" : "border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-300 hover:text-white"}`}
                  title="Xem mô phỏng 3D mặt cắt kiến trúc & video thực tế CCTV bên trong chuồng"
                >
                  <Video className="w-3 h-3" />
                  <span>3D & VIDEO THỰC TẾ</span>
                </button>
                <button
                  onClick={() => setShowAllCoverage((prev) => !prev)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-sm' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                  }`}
                  title="Bật/tắt lưới phủ sóng toàn bộ camera"
                >
                  {showAllCoverage ? 'ẨN LƯỚI PHỦ' : 'LƯỚI PHỦ 100%'}
                </button>

                <div className={`flex items-center rounded border text-[10px] font-mono ${isLight ? "border-slate-300 bg-white text-slate-700" : "border-[#28292f] bg-[#18191d] text-white"}`}>
                  <button
                    onClick={() => setZoomLevel((prev) => Math.max(1, +(prev - 0.3).toFixed(1)))}
                    disabled={zoomLevel <= 1}
                    className="px-1.5 py-0.5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-neutral-300 hover:text-white cursor-pointer"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="w-2.5 h-2.5" />
                  </button>
                  <span className={`px-1.5 font-bold min-w-[28px] text-center text-[10px] ${isLight ? "text-slate-900" : "text-white"}`}>
                    {zoomLevel === 1 ? 'Fit' : `${zoomLevel}x`}
                  </span>
                  <button
                    onClick={() => setZoomLevel((prev) => Math.min(2.2, +(prev + 0.3).toFixed(1)))}
                    disabled={zoomLevel >= 2.2}
                    className="px-1.5 py-0.5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-neutral-300 hover:text-white cursor-pointer"
                    title="Phóng to"
                  >
                    <ZoomIn className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sơ đồ 2D dạng SVG kỹ thuật cao */}
          <div className={`w-full relative flex items-center ${zoomLevel > 1 ? 'overflow-x-auto scrollbar-thin justify-start' : 'overflow-hidden justify-center'}`}>

            <svg
                viewBox="0 0 1685 366"
                style={{
                  minWidth: zoomLevel > 1 ? `${zoomLevel * 100}%` : '100%'
                }}
                className={`w-full h-auto block select-none transition-all duration-200 cad-blueprint-svg ${isLight ? "cad-light" : "cad-dark"}`}
              >
                <defs>
                  {/* Subtle Technical CAD Grid */}
                  <pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="20" y2="0" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                    <line x1="0" y1="0" x2="0" y2="20" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                  </pattern>

                  {/* Glass Elevation Filter for 3D Zone Highlight */}
                  <filter id="glassElevation" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="6" stdDeviation="12" floodColor="#000000" floodOpacity="0.95" />
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#000000" floodOpacity="0.7" />
                  </filter>

                  {/* Red Glass Filter for Sick Cow Zones (Bò Bệnh Cảnh Báo Đỏ Glass) */}
                  <filter id="redGlassGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#ef4444" floodOpacity="0.9" />
                    <feDropShadow dx="0" dy="4" stdDeviation="14" floodColor="#ef4444" floodOpacity="0.5" />
                  </filter>
                  <filter id="redGlassGlowActive" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#ef4444" floodOpacity="0.9" />
                    <feDropShadow dx="0" dy="4" stdDeviation="14" floodColor="#ef4444" floodOpacity="0.5" />
                  </filter>
                  <filter id="orangeGlassGlowActive" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#f59e0b" floodOpacity="0.9" />
                    <feDropShadow dx="0" dy="3" stdDeviation="12" floodColor="#f59e0b" floodOpacity="0.5" />
                  </filter>
                  {/* ClipPath bo tròn đúng cung mâm xoay, triệt tiêu mọi góc nhọn cắt qua vòng tròn */}
                  <clipPath id="rotaryPlatformClip">
                    <circle cx="920" cy="184" r="154" />
                  </clipPath>
                  <filter id="greenLedGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#10b981" floodOpacity="0.95" />
                  </filter>
                  <filter id="redLedGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#ef4444" floodOpacity="1" />
                  </filter>

                  {/* Họa tiết kính kẻ sọc kỹ thuật cho khu vực bò bệnh */}
                  <pattern id="redGlassStripe" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="20" stroke="rgba(239, 68, 68, 0.35)" strokeWidth="3" />
                  </pattern>

                  {/* Boundary clip path so optical beams are sliced flush at barn exterior walls */}
                  <clipPath id="barnBoundsClip">
                    <rect x="20" y="18" width="1660" height="333" rx="6" />
                  </clipPath>

                  {/* Gradient for FOV light cone anchored at camera coordinates */}
                  {(hoveredCam || selectedCam) && (
                    <radialGradient
                      id="fovGlow"
                      gradientUnits="userSpaceOnUse"
                      cx={(hoveredCam || selectedCam).pos2d.x}
                      cy={(hoveredCam || selectedCam).pos2d.y}
                      r={getFovRadius(hoveredCam || selectedCam)}
                    >
                      <stop offset="0%" stopColor="rgba(255, 255, 255, 0.40)" />
                      <stop offset="45%" stopColor="rgba(255, 255, 255, 0.12)" />
                      <stop offset="100%" stopColor="rgba(255, 255, 255, 0.0)" />
                    </radialGradient>
                  )}
                </defs>

                {/* ==================================================== */}
                {/* 2D LAYOUT 1: CHUỒNG NUÔI 166M X 33.3M (HOUSING BARN) */}
                {/* Tỷ lệ thực 1:10 (1660 x 333 units = 166m x 33.3m)    */}
                {/* ==================================================== */}
                {barnType === 'housing' && (
                  <g>
                    {/* NỀN TOÀN NHÀ CHUỒNG (1660 x 333) */}
                    <rect x="20" y="18" width="1660" height="333" rx="8" fill={isLight ? "#f8fafc" : "#0c0c0c"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.25)"} strokeWidth="1.8" />
                    <rect x="20" y="18" width="1660" height="333" fill="url(#cadGrid)" />

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÊN (166.0 METERS) */}
                    <line x1="20" y1="9" x2="1680" y2="9" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="20" y1="5" x2="20" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="1680" y1="5" x2="1680" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text x="850" y="7" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace" fontWeight="700">
                      ◀ CHIỀU DÀI 166.0 MÉT (22 NHỊP KHUNG THÉP TIỀN CHẾ I-BEAM × 7.55M · 4 KHOANG DỌC A/B/C/D) ▶
                    </text>

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÁI (33.3 METERS) */}
                    <line x1="11" y1="18" x2="11" y2="351" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="7" y1="18" x2="15" y2="18" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="7" y1="351" x2="15" y2="351" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text
                      x="-184"
                      y="9"
                      transform="rotate(-90)"
                      textAnchor="middle"
                      fill="#a3a3a3"
                      fontSize="7.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      ◀ RỘNG 33.3 MÉT (CHUỒNG 6 HÀNG Ô FREESTALL TH TRUE MILK) ▶
                    </text>

                    {/* 22 NHỊP CỘT THÉP I-BEAM & DẦM KÈO THÉP NÓC CHUỒNG (TRUSSES) */}
                    {Array.from({ length: 23 }).map((_, i) => {
                      const cx = 20 + i * (1660 / 22);
                      return (
                        <g key={`truss-${i}`}>
                          {/* Dầm kèo nóc chạy ngang */}
                          <line
                            x1={cx}
                            y1="18"
                            x2={cx}
                            y2="351"
                            stroke="rgba(255,255,255,0.035)"
                            strokeWidth="1"
                            strokeDasharray="6 4"
                          />
                          {/* Cột I-Beam tường Bắc */}
                          <rect x={cx - 3.5} y="15" width="7" height="6" rx="1" fill="#2e2e2e" stroke="#777777" strokeWidth="0.8" />
                          {/* Cột I-Beam tường Nam */}
                          <rect x={cx - 3.5} y="348" width="7" height="6" rx="1" fill="#2e2e2e" stroke="#777777" strokeWidth="0.8" />
                        </g>
                      );
                    })}

                    {/* ================================================= */}
                    {/* 3 LỐI SANG NGANG CROSSOVERS (CẮT QUA DÃY Ô NẰM BẮC & NAM) */}
                    {/* Bò đi lại giữa ô nằm & máng ăn trong cùng dãy - KHÔNG BĂNG QUA MÁNG TMR */}
                    {/* ================================================= */}

                    {/* Crossover 1: Mốc 40m (x = 420 - 450) */}
                    {/* Nhánh Bắc: Nối ô nằm Bắc ra lối cào phân Bắc */}
                    <rect x="420" y="20" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam: Nối ô nằm Nam ra lối cào phân Nam */}
                    <rect x="420" y="210" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="435" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 40M</text>
                    <text x="435" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 1</text>

                    {/* Máng nước phao cơ Bắc & Chổi massage #1 tại Crossover 1 Bắc */}
                    <g transform="translate(423, 40)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Chổi xoay massage #1 (Dãy Bắc) */}
                    <g transform="translate(435, 80)">
                      <circle r="14" fill="#1e1e1e" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                      {Array.from({ length: 8 }).map((_, bi) => (
                        <line
                          key={`b1-${bi}`}
                          x1="0"
                          y1="0"
                          x2={14 * Math.cos((bi * 45 * Math.PI) / 180)}
                          y2={14 * Math.sin((bi * 45 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="0.9"
                        />
                      ))}
                      <circle r="4" fill="#383838" stroke="#ffffff" strokeWidth="0.8" />
                    </g>
                    {/* Máng nước phao cơ Nam tại Crossover 1 Nam */}
                    <g transform="translate(423, 305)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* Crossover 2: Lối Sang Ngang Trung Tâm Mốc 83m (x = 845 - 885) */}
                    {/* Nhánh Bắc */}
                    <rect x="845" y="20" width="40" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam */}
                    <rect x="845" y="210" width="40" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="865" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 83M (GIỮA)</text>
                    <text x="865" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 2</text>
                    {/* Cụm máng nước đôi inox trung tâm Bắc */}
                    <g transform="translate(850, 40)">
                      <rect width="30" height="13" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6.5" x2="26" y2="6.5" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Cụm máng nước đôi inox trung tâm Nam */}
                    <g transform="translate(850, 305)">
                      <rect width="30" height="13" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6.5" x2="26" y2="6.5" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* Crossover 3: Mốc 126m (x = 1275 - 1305) */}
                    {/* Nhánh Bắc */}
                    <rect x="1275" y="20" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam */}
                    <rect x="1275" y="210" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="1290" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 126M</text>
                    <text x="1290" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 3</text>
                    {/* Máng nước phao cơ Bắc */}
                    <g transform="translate(1278, 40)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Chổi xoay massage #2 (Dãy Nam) */}
                    <g transform="translate(1290, 275)">
                      <circle r="14" fill="#1e1e1e" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                      {Array.from({ length: 8 }).map((_, bi) => (
                        <line
                          key={`b2-${bi}`}
                          x1="0"
                          y1="0"
                          x2={14 * Math.cos((bi * 45 * Math.PI) / 180)}
                          y2={14 * Math.sin((bi * 45 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="0.9"
                        />
                      ))}
                      <circle r="4" fill="#383838" stroke="#ffffff" strokeWidth="0.8" />
                    </g>
                    {/* Máng nước phao cơ Nam */}
                    <g transform="translate(1278, 305)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* ================================================= */}
                    {/* DÃY BẮC (14.1M = 141PX · Y: 18 - 159)             */}
                    {/* 3 Hàng ô nằm đệm cát Bắc + Hành lang cào phân Bắc */}
                    {/* ================================================= */}
                    
                    {/* 3 HÀNG Ô NẰM ĐỆM CÁT BẮC (y: 18 - 118, 100px) */}
                    <rect x="22" y="20" width="1656" height="98" fill="#111111" />
                    
                    {/* Vách ngăn ô nằm chữ U inox DeLaval trên toàn bộ dãy Bắc */}
                    {Array.from({ length: 76 }).map((_, i) => {
                      const cx = 35 + i * 21.6;
                      // Don't render inside crossovers
                      if ((cx > 415 && cx < 455) || (cx > 840 && cx < 890) || (cx > 1270 && cx < 1310)) return null;
                      return (
                        <g key={`cubicle-top-${i}`}>
                          {/* Hàng 1 sát tường */}
                          <path
                            d={`M ${cx} 20 L ${cx} 50 A 3 3 0 0 0 ${cx + 5} 50 L ${cx + 5} 20`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                          {/* Hàng 2 & 3 úp đầu vào nhau */}
                          <path
                            d={`M ${cx} 60 L ${cx} 115 A 3 3 0 0 0 ${cx + 5} 115 L ${cx + 5} 60`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    {/* Thanh cản vai (Neck rails) & Chặn ngực (Brisket boards) */}
                    <line x1="22" y1="38" x2="1678" y2="38" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    <line x1="22" y1="85" x2="1678" y2="85" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />


                    {/* 6 Quạt trần thông gió HVLS (7.3m) Dãy Bắc */}
                    {[220, 560, 750, 980, 1170, 1490].map((fx) => (
                      <g key={`hvls-top-${fx}`} transform={`translate(${fx}, 68)`}>
                        <circle r="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-14" y1="0" x2="14" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <line x1="0" y1="-14" x2="0" y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <circle r="2.8" fill="#404040" stroke="#ffffff" strokeWidth="0.6" />
                      </g>
                    ))}

                    {/* Nhãn phân khu Dãy Ô Nằm Cát Bắc */}
                    <rect x="35" y="24" width="160" height="15" rx="3" fill="#1b1b1b" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
                    <text x="42" y="34.5" fill="#e5e5e5" fontSize="8" fontWeight="800">DÃY Ô NẰM CÁT (BẮC · 3 HÀNG)</text>
                    <text x="180" y="34.5" fill="#888888" fontSize="7" fontFamily="monospace">150 Ô</text>

                    {/* HÀNH LANG CÀO PHÂN BẮC (y: 118 - 159, 41px) */}
                    <rect x="22" y="118" width="1656" height="41" fill="#0f0f0f" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                    {/* Bê tông xẻ rãnh chống trượt */}
                    {Array.from({ length: 42 }).map((_, i) => (
                      <line
                        key={`groove-north-${i}`}
                        x1={30 + i * 40}
                        y1="120"
                        x2={30 + i * 40}
                        y2="157"
                        stroke="rgba(255,255,255,0.025)"
                        strokeWidth="0.8"
                      />
                    ))}
                    {/* Rãnh cáp và cánh cào phân tự động Bắc */}
                    <line x1="22" y1="138.5" x2="1678" y2="138.5" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="6 4" />
                    <path d="M 680 126 L 695 138.5 L 680 151" stroke="rgba(255,255,255,0.3)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <text x="702" y="141" fill="#666666" fontSize="6.5" fontFamily="monospace">CÁNH CÀO TỰ ĐỘNG BẮC</text>

                    {/* ================================================= */}
                    {/* TRỤC MÁNG ĂN TMR TRUNG TÂM (5.1M = 51PX · Y: 159 - 210) */}
                    {/* ================================================= */}
                    <rect x="22" y="159" width="1656" height="51" fill="#141414" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                    
                    {/* Lòng đường máng ăn bê tông mài phẳng */}
                    <rect x="22" y="171" width="1656" height="27" fill="#101010" />
                    {/* Tim đường phân làn xe TMR */}
                    <line x1="22" y1="184.5" x2="1678" y2="184.5" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeDasharray="8 6" />

                    {/* Thảm cỏ tươi TMR xanh 2 mép máng ăn */}
                    <rect x="22" y="160" width="1656" height="11" fill="#1a2918" />
                    <rect x="22" y="198" width="1656" height="11" fill="#1a2918" />
                    {/* Hạt cỏ xanh tự nhiên */}
                    {Array.from({ length: 65 }).map((_, i) => (
                      <g key={`feed-grass-${i}`}>
                        <circle cx={30 + i * 25.5} cy="165" r="1.1" fill="#22c55e" opacity="0.4" />
                        <circle cx={35 + i * 25.5} cy="204" r="1.1" fill="#22c55e" opacity="0.4" />
                      </g>
                    ))}

                    {/* Rào tự khóa Headlock (Self-locking Headlocks) 2 bên trục ăn */}
                    {Array.from({ length: 90 }).map((_, i) => {
                      const hx = 28 + i * 18.2;
                      if ((hx > 418 && hx < 452) || (hx > 842 && hx < 888) || (hx > 1272 && hx < 1308)) return null;
                      return (
                        <g key={`feed-headlock-${i}`}>
                          <line x1={hx} y1="159" x2={hx + 3} y2="169" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx + 6} y1="159" x2={hx + 3} y2="169" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx} y1="210" x2={hx + 3} y2="200" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx + 6} y1="210" x2={hx + 3} y2="200" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                        </g>
                      );
                    })}


                    {/* Robot AGV vun cỏ tự động (DeLaval OptiDuo / Lely Juno) */}
                    <g transform="translate(780, 184.5)">
                      <circle r="12" fill={isLight ? "#f1f5f9" : "#181818"} stroke={isLight ? "#475569" : "#ffffff"} strokeWidth="1.2" />
                      <circle r="6" fill={isLight ? "#cbd5e1" : "#262626"} />
                      <circle cx="0" cy="0" r="2.2" fill={isLight ? "#0f172a" : "#ffffff"} />
                      <rect x="-24" y="14" width="48" height="11" rx="3" fill={isLight ? "#ffffff" : "#101010"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="0.6" />
                      <text x="0" y="22" textAnchor="middle" fill={isLight ? "#0f172a" : "#d4d4d4"} fontSize="6" fontWeight="800" fontFamily="monospace">AGV OPTIDUO</text>
                    </g>

                    {/* Nhãn trục giữa máng ăn TMR */}
                    <rect x="520" y="177" width="105" height="15" rx="3" fill={isLight ? "#ffffff" : "#1e1e1e"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="0.7" />
                    <text x="572" y="187.5" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7.5" fontWeight="800">TRỤC MÁNG ĂN TMR</text>

                    {/* ================================================= */}
                    {/* DÃY NAM (14.1M = 141PX · Y: 210 - 351)            */}
                    {/* Hành lang cào phân Nam + 3 Hàng ô nằm đệm cát Nam */}
                    {/* ================================================= */}
                    
                    {/* HÀNH LANG CÀO PHÂN NAM (y: 210 - 251, 41px) */}
                    <rect x="22" y="210" width="1656" height="41" fill="#0f0f0f" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                    {Array.from({ length: 42 }).map((_, i) => (
                      <line
                        key={`groove-south-${i}`}
                        x1={30 + i * 40}
                        y1="212"
                        x2={30 + i * 40}
                        y2="249"
                        stroke="rgba(255,255,255,0.025)"
                        strokeWidth="0.8"
                      />
                    ))}
                    <line x1="22" y1="230.5" x2="1678" y2="230.5" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="6 4" />
                    <path d="M 680 218 L 695 230.5 L 680 243" stroke="rgba(255,255,255,0.3)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <text x="702" y="233" fill="#666666" fontSize="6.5" fontFamily="monospace">CÁNH CÀO TỰ ĐỘNG NAM</text>

                    {/* 3 HÀNG Ô NẰM ĐỆM CÁT NAM (y: 251 - 349, 98px) */}
                    <rect x="22" y="251" width="1656" height="98" fill="#111111" />
                    
                    {/* Vách ngăn ô nằm chữ U inox DeLaval trên toàn bộ dãy Nam */}
                    {Array.from({ length: 76 }).map((_, i) => {
                      const cx = 35 + i * 21.6;
                      if ((cx > 415 && cx < 455) || (cx > 840 && cx < 890) || (cx > 1270 && cx < 1310)) return null;
                      return (
                        <g key={`cubicle-bot-${i}`}>
                          {/* Hàng 1 & 2 úp đầu vào nhau */}
                          <path
                            d={`M ${cx} 308 L ${cx} 255 A 3 3 0 0 1 ${cx + 5} 255 L ${cx + 5} 308`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                          {/* Hàng 3 sát tường Nam */}
                          <path
                            d={`M ${cx} 349 L ${cx} 318 A 3 3 0 0 1 ${cx + 5} 318 L ${cx + 5} 349`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    <line x1="22" y1="284" x2="1678" y2="284" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    <line x1="22" y1="330" x2="1678" y2="330" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />


                    {/* 6 Quạt trần thông gió HVLS (7.3m) Dãy Nam */}
                    {[220, 560, 750, 980, 1170, 1490].map((fx) => (
                      <g key={`hvls-bot-${fx}`} transform={`translate(${fx}, 300)`}>
                        <circle r="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-14" y1="0" x2="14" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <line x1="0" y1="-14" x2="0" y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <circle r="2.8" fill="#404040" stroke="#ffffff" strokeWidth="0.6" />
                      </g>
                    ))}

                    {/* Nhãn phân khu Dãy Ô Nằm Cát Nam */}
                    <rect x="35" y="328" width="160" height="15" rx="3" fill="#1b1b1b" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
                    <text x="42" y="338.5" fill="#e5e5e5" fontSize="8" fontWeight="800">DÃY Ô NẰM CÁT (NAM · 3 HÀNG)</text>
                    <text x="180" y="338.5" fill="#888888" fontSize="7" fontFamily="monospace">150 Ô</text>

                    {/* ================================================= */}
                    {/* HAI ĐẦU HỒI ĐÔNG & TÂY (CỬA CUỐN XE RẢI TMR VÀO/RA) */}
                    {/* ================================================= */}
                    
                    {/* Đầu hồi Tây (x: 20) */}
                    <rect x="20" y="165" width="6" height="39" rx="1.5" fill="#2d2d2d" stroke="#ffffff" strokeWidth="0.8" />
                    <text x="27" y="156" fill="#a3a3a3" fontSize="6.5" fontFamily="monospace" fontWeight="700">CỬA TÂY (VÀO)</text>

                    {/* Đầu hồi Đông (x: 1674) */}
                    <rect x="1674" y="165" width="6" height="39" rx="1.5" fill="#2d2d2d" stroke="#ffffff" strokeWidth="0.8" />
                    <text x="1673" y="156" textAnchor="end" fill="#a3a3a3" fontSize="6.5" fontFamily="monospace" fontWeight="700">CỬA ĐÔNG (RA)</text>

                    {/* NHÃN 4 PHÂN KHOANG A, B, C, D DƯỚI ĐÁY */}
                    <text x="220" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG A (0 - 40M) ▶</text>
                    <text x="645" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG B (40 - 83M) ▶</text>
                    <text x="1080" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG C (83 - 126M) ▶</text>
                    <text x="1490" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG D (126 - 166M) ▶</text>

                    {/* ================================================= */}
                    {/* KHU VỰC TƯƠNG TÁC RÊ CHUỘT (INTERACTIVE HITBOXES) */}
                    {/* ================================================= */}
                    {/* 1. Máng cỏ TMR */}
                    <rect
                      x="22"
                      y="159"
                      width="1656"
                      height="51"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[0])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 2. Rào Headlock 2 bên */}
                    <rect
                      x="22"
                      y="153"
                      width="1656"
                      height="12"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="22"
                      y="204"
                      width="1656"
                      height="12"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 3. Dãy Ô nằm đệm cát Bắc */}
                    <rect
                      x="22"
                      y="20"
                      width="1656"
                      height="98"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[2])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 4. Hành lang cào phân Bắc */}
                    <rect
                      x="22"
                      y="118"
                      width="1656"
                      height="41"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[3])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 5. Hành lang cào phân Nam */}
                    <rect
                      x="22"
                      y="210"
                      width="1656"
                      height="41"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[4])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 6. Dãy Ô nằm đệm cát Nam */}
                    <rect
                      x="22"
                      y="251"
                      width="1656"
                      height="98"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[5])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 7. Ba lối sang ngang Crossover */}
                    <rect
                      x="420"
                      y="18"
                      width="30"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="845"
                      y="18"
                      width="40"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="1275"
                      y="18"
                      width="30"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />

                    {/* ==================================================== */}
                    {/* RED GLASS LAYER: CHỈ HIỆN ĐỎ TẠI ĐÚNG PHÂN ĐOẠN/KHOANG CỦA CAMERA CÓ BÒ BỆNH */}
                    {/* Không hiện đỏ nguyên cả dãy 166m; mỗi camera chỉ bao quát phân đoạn của nó */}
                    {/* ==================================================== */}
                    {activeCameras.map((cam) => {
                      const cCows = getCowsForCamera(cam.id, cam.code);
                      const critCow = cCows.find(c => c.severity === 'critical');
                      const warnCow = !critCow ? cCows.find(c => c.severity === 'warning') : null;
                      const sickCow = critCow || warnCow;

                      if (!sickCow || !cam.installSpecs?.floorRect) return null;

                      const { x, y, width, height } = cam.installSpecs.floorRect;
                      const isCamSelected = selectedCam?.id === cam.id;
                      const badgeX = cam.installSpecs?.alertBadgePos?.x ?? (x + width / 2);
                      const badgeY = cam.installSpecs?.alertBadgePos?.y ?? (y + height / 2);

                      const shortCondition = sickCow.conditionType === 'lameness'
                        ? 'QUÈ MÓNG'
                        : sickCow.conditionType === 'mastitis'
                        ? 'VIÊM VÚ'
                        : sickCow.conditionType === 'fever'
                        ? 'SỐT CAO'
                        : 'BỆNH';

                      return (
                        <g
                          key={`sick-seg-${cam.id}`}
                          className="cursor-pointer transition-all duration-200"
                          onClick={() => {
                            setSelectedCam(cam);
                            handleSelectCow(sickCow);
                          }}
                        >
                          {/* 1. Nền Đỏ Glass bao phủ ĐÚNG phân đoạn camera quản lý */}
                          <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            rx={height > 60 ? 6 : 4}
                            fill={critCow ? "rgba(239, 68, 68, 0.22)" : "rgba(245, 158, 11, 0.18)"}
                            stroke={critCow ? "#ef4444" : "#f59e0b"}
                            strokeWidth={isCamSelected ? 2.5 : 1.5}
                            strokeDasharray={isCamSelected ? "none" : "6 3"}
                            filter={isCamSelected ? "url(#redGlassGlowActive)" : "url(#redGlassGlow)"}
                            className={isCamSelected ? "animate-pulse" : ""}
                          />
                          <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            rx={height > 60 ? 6 : 4}
                            fill="url(#redGlassStripe)"
                            opacity={isCamSelected ? 0.35 : 0.2}
                          />

                          {/* 2. Thẻ Tag Cảnh Báo Nhỏ Gọn nằm gọn trong phân đoạn của camera */}
                          <g transform={`translate(${badgeX}, ${badgeY})`}>
                            <rect
                              x="-90"
                              y="-11"
                              width="180"
                              height="22"
                              rx="11"
                              fill={critCow ? "rgba(220, 38, 38, 0.94)" : "rgba(217, 119, 6, 0.94)"}
                              stroke={critCow ? "#fca5a5" : "#fde68a"}
                              strokeWidth="1.2"
                              filter="drop-shadow(0 3px 8px rgba(0,0,0,0.7))"
                            />
                            <circle cx="-76" cy="0" r={isCamSelected ? 3.5 : 2.5} fill="#ffffff" className={isCamSelected ? "animate-ping" : ""} />
                            <circle cx="-76" cy="0" r="2" fill="#ffffff" />
                            <text
                              x="6"
                              y="3"
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="8.5"
                              fontWeight="800"
                              fontFamily="monospace"
                              letterSpacing="0.3px"
                            >
                              ⚠️ BÒ #{sickCow.id} ({shortCondition})
                            </text>
                          </g>
                        </g>
                      );
                    })}

                    {/* ================================================= */}
                    {/* GLASS HIGHLIGHT NỔI KHỐI KHI RÊ CHUỘT VÀO KHU VỰC  */}
                    {/* ================================================= */}
                    {hoveredZone && hoveredZone.barnType === 'housing' && (
                      <g pointerEvents="none" className="transition-all duration-150">
                        {hoveredZone.id === 'tmr' && (
                          <rect
                            x="20"
                            y="159"
                            width="1660"
                            height="51"
                            rx="5"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'headlock' && (
                          <>
                            <rect
                              x="20"
                              y="152"
                              width="1660"
                              height="16"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="20"
                              y="201"
                              width="1660"
                              height="16"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                          </>
                        )}
                        {hoveredZone.id === 'north_cubicles' && (
                          <rect
                            x="20"
                            y="20"
                            width="1660"
                            height="98"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'north_alley' && (
                          <rect
                            x="20"
                            y="118"
                            width="1660"
                            height="41"
                            rx="4"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'south_alley' && (
                          <rect
                            x="20"
                            y="210"
                            width="1660"
                            height="41"
                            rx="4"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'south_cubicles' && (
                          <rect
                            x="20"
                            y="251"
                            width="1660"
                            height="98"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'crossovers' && (
                          <>
                            {/* Crossover 1 (Bắc & Nam) */}
                            <rect
                              x="420"
                              y="20"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="420"
                              y="210"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            {/* Crossover 2 (Bắc & Nam) */}
                            <rect
                              x="845"
                              y="20"
                              width="40"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="845"
                              y="210"
                              width="40"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            {/* Crossover 3 (Bắc & Nam) */}
                            <rect
                              x="1275"
                              y="20"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="1275"
                              y="210"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                          </>
                        )}
                      </g>
                    )}
                  </g>
                )}

                {/* ==================================================== */}
                {/* 2D LAYOUT 2: TRUNG TÂM VẮT SỮA MÂM XOAY 72 CHỖ       */}
                {/* Tỷ lệ kỹ thuật CAD chuẩn 1:10 (Khớp 1685 x 366 ViewBox) */}
                {/* ==================================================== */}
                {barnType === 'milking' && (
                  <g>
                    {/* NỀN TOÀN NHÀ TRUNG TÂM VẮT SỮA */}
                    <rect x="20" y="18" width="1645" height="333" rx="8" fill={isLight ? "#f8fafc" : "#080a0f"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.22)"} strokeWidth="1.8" />
                    <rect x="20" y="18" width="1645" height="333" fill="url(#cadGrid)" />

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÊN */}
                    <line x1="20" y1="9" x2="1665" y2="9" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="20" y1="5" x2="20" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="1665" y1="5" x2="1665" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text x="850" y="7" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace" fontWeight="700">
                      ◀ TRUNG TÂM VẮT SỮA CÔNG NGHIỆP TỰ ĐỘNG · MÂM XOAY 72 CHỖ ROTARY PARLOR (CÔNG SUẤT 450 CON/GIỜ) ▶
                    </text>

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÁI */}
                    <line x1="11" y1="18" x2="11" y2="351" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="7" y1="18" x2="15" y2="18" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="7" y1="351" x2="15" y2="351" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text
                      x="-184"
                      y="9"
                      transform="rotate(-90)"
                      textAnchor="middle"
                      fill="#a3a3a3"
                      fontSize="7.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      ◀ RỘNG 33.3 MÉT (TIÊU CHUẨN VỆ SINH HACCP & ISO 22000) ▶
                    </text>

                    {/* DẦM KÈO THÉP NÓC NHÀ TRUNG TÂM */}
                    {Array.from({ length: 14 }).map((_, i) => {
                      const cx = 20 + i * (1645 / 13);
                      return (
                        <g key={`m-truss-${i}`}>
                          <line
                            x1={cx}
                            y1="18"
                            x2={cx}
                            y2="351"
                            stroke="rgba(255,255,255,0.035)"
                            strokeWidth="1"
                            strokeDasharray="6 4"
                          />
                          <rect x={cx - 3.5} y="15" width="7" height="6" rx="1" fill="#242832" stroke="#6b7280" strokeWidth="0.8" />
                          <rect x={cx - 3.5} y="348" width="7" height="6" rx="1" fill="#242832" stroke="#6b7280" strokeWidth="0.8" />
                        </g>
                      );
                    })}

                    {/* ================================================= */}
                    {/* KHU 1: SÂN CHỜ VẮT SỮA & CỔNG DỒN BÒ TỰ ĐỘNG     */}
                    {/* ================================================= */}
                    <g>
                      <rect x="25" y="22" width="460" height="325" rx="6" fill={isLight ? "#f8fafc" : "#0d1017"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.14)"} strokeWidth="1.2" />
                      
                      {/* Badge Tên Khu Vực */}
                      <rect x="35" y="28" width="280" height="18" rx="4" fill={isLight ? "#f1f5f9" : "#181d28"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="0.8" />
                      <text x="45" y="41" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="9" fontWeight="800">SÂN CHỜ VẮT SỮA (24M × 18M) · 280 BÒ</text>

                      {/* Rãnh khía sàn bê tông ma sát */}
                      {Array.from({ length: 9 }).map((_, i) => (
                        <line
                          key={`holding-groove-${i}`}
                          x1="35"
                          y1={65 + i * 32}
                          x2="440"
                          y2={65 + i * 32}
                          stroke="rgba(255,255,255,0.03)"
                          strokeWidth="1"
                          strokeDasharray="8 6"
                        />
                      ))}

                      {/* 4 Quạt trần Cyclone làm mát giải nhiệt */}
                      {[
                        { x: 85, y: 90 },
                        { x: 85, y: 275 },
                        { x: 340, y: 90 },
                        { x: 340, y: 275 }
                      ].map((fan, idx) => (
                        <g key={`holding-fan-${idx}`} transform={`translate(${fan.x}, ${fan.y})`}>
                          <circle r="14" fill="#141720" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                          <circle r="3.5" fill="#cbd5e1" />
                          <line x1="-12" y1="0" x2="12" y2="0" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                          <line x1="0" y1="-12" x2="0" y2="12" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                          <text x="0" y="22" textAnchor="middle" fill="#71717a" fontSize="6.5" fontFamily="monospace">CYCLONE #{idx + 1}</text>
                        </g>
                      ))}

                      {/* 3 Làn rào dẫn hướng dồn đàn uốn cong */}
                      <path d="M 170 115 C 260 115, 340 145, 435 170" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeDasharray="5 3" />
                      <path d="M 170 245 C 260 245, 340 215, 435 198" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeDasharray="5 3" />

                      {/* Phễu thu hẹp vào lối đi 1 con */}
                      <path d="M 370 45 L 440 165" stroke="#4b5563" strokeWidth="2" strokeLinecap="round" />
                      <path d="M 370 325 L 440 205" stroke="#4b5563" strokeWidth="2" strokeLinecap="round" />

                      {/* Cổng dồn bò thủy lực di động (Crowd Gate) */}
                      <g transform="translate(145, 32)">
                        {/* Ray trượt thép trên và dưới */}
                        <line x1="-110" y1="2" x2="270" y2="2" stroke="#52525b" strokeWidth="2" />
                        <line x1="-110" y1="302" x2="270" y2="302" stroke="#52525b" strokeWidth="2" />
                        {/* Thanh xà dồn bò thép chữ I có vạch cảnh báo an toàn */}
                        <rect x="0" y="5" width="16" height="295" rx="3" fill="#1e2430" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                        {Array.from({ length: 12 }).map((_, i) => (
                          <line
                            key={`gate-stripe-${i}`}
                            x1="2"
                            y1={15 + i * 24}
                            x2="14"
                            y2={25 + i * 24}
                            stroke="#eab308"
                            strokeWidth="1.5"
                          />
                        ))}
                        {/* Động cơ kéo thủy lực hai đầu */}
                        <rect x="-3" y="0" width="22" height="10" rx="2" fill="#3f3f46" stroke="#ffffff" strokeWidth="0.8" />
                        <rect x="-3" y="295" width="22" height="10" rx="2" fill="#3f3f46" stroke="#ffffff" strokeWidth="0.8" />
                        <text x="24" y="152" fill="#facc15" fontSize="8" fontWeight="700" fontFamily="monospace">
                          ▶ CỔNG DỒN ĐÀN THỦY LỰC (0.5m/phút)
                        </text>
                      </g>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 2: LỐI VÀO MÂM XOAY & CỬA QUÉT THẺ TAI RFID   */}
                    {/* ================================================= */}
                    <g>
                      <rect x="495" y="145" width="160" height="110" rx="6" fill={isLight ? "#f8fafc" : "#10141d"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.16)"} strokeWidth="1" />
                      
                      <rect x="505" y="152" width="140" height="16" rx="4" fill={isLight ? "#f1f5f9" : "#1c212d"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="0.8" />
                      <text x="515" y="163" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="8" fontWeight="800">LỐI VÀO & ĂNG-TEN RFID</text>

                      {/* Rào dẫn hướng thép mạ kẽm */}
                      <path d="M 495 178 L 655 178" stroke={isLight ? "#94a3b8" : "#6b7280"} strokeWidth="2.5" />
                      <path d="M 495 222 L 655 222" stroke={isLight ? "#94a3b8" : "#6b7280"} strokeWidth="2.5" />

                      {/* Đệm cao su chống trượt */}
                      <rect x="500" y="180" width="150" height="40" fill={isLight ? "#ffffff" : "#181b24"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.06)"} strokeWidth="0.8" />

                      {/* Cổng quét RFID Allflex & Cảm biến quang học */}
                      <rect x="555" y="168" width="8" height="64" rx="2" fill={isLight ? "#f1f5f9" : "#1e1e1e"} stroke={isLight ? "#475569" : "#ffffff"} strokeWidth="1.2" />
                      <line x1="559" y1="178" x2="559" y2="222" stroke={isLight ? "#64748b" : "#ffffff"} strokeWidth="1.5" strokeDasharray="3 2" />
                      <circle cx="559" cy="172" r="2.5" fill={isLight ? "#0f172a" : "#ffffff"} />
                      
                      <text x="572" y="196" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7.5" fontWeight="700" fontFamily="monospace">RFID: 0.8s/con</text>
                      <text x="572" y="208" fill={isLight ? "#475569" : "#a3a3a3"} fontSize="7" fontFamily="monospace">1 con / 8.5s</text>

                      {/* Cửa hãm nhịp bước (Pacing Flapper) */}
                      <line x1="640" y1="178" x2="628" y2="198" stroke={isLight ? "#94a3b8" : "#737373"} strokeWidth="2.5" strokeLinecap="round" />
                    </g>

                    {/* ================================================= */}
                    {/* KHU 3: MÂM XOAY VẮT SỮA CÔNG NGHIỆP 72 CHỖ        */}
                    {/* KHU 4: HỐ THAO TÁC TRUNG TÂM (OPERATOR PIT)       */}
                    {/* ================================================= */}
                    <g id="rotary-parlor-center">
                      {/* Vành móng bê tông mâm xoay */}
                      <circle cx="920" cy="184" r="156" fill={isLight ? "#f1f5f9" : "#0d1017"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="1.5" />
                      
                      {/* Sàn xoay bê tông 72 buồng DeLaval PR3100HD */}
                      <circle cx="920" cy="184" r="152" fill={isLight ? "#ffffff" : "#141822"} stroke={isLight ? "#94a3b8" : "rgba(255,255,255,0.3)"} strokeWidth="2" />
                      
                      {/* Vành ray răng bánh lăn chuyển động (Gear Track) */}
                      <circle cx="920" cy="184" r="153.5" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />

                      {/* 72 Vách ngăn buồng vắt hình nan hoa (Radial divider bails) */}
                      {Array.from({ length: 72 }).map((_, i) => {
                        const deg = i * 5;
                        const rad = (deg * Math.PI) / 180;
                        const x1 = 920 + 98 * Math.cos(rad);
                        const y1 = 184 + 98 * Math.sin(rad);
                        const x2 = 920 + 150 * Math.cos(rad);
                        const y2 = 184 + 150 * Math.sin(rad);
                        const isMainStall = i % 6 === 0;

                        return (
                          <g key={`bail-${i}`}>
                            <line
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke={isMainStall ? (isLight ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.45)") : (isLight ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.18)")}
                              strokeWidth={isMainStall ? "1.4" : "0.8"}
                            />
                            {/* Máng đựng thức ăn tinh & Khóa cổ buồng */}
                            <circle
                              cx={920 + 104 * Math.cos(rad)}
                              cy={184 + 104 * Math.sin(rad)}
                              r="1.8"
                              fill={isLight ? "#94a3b8" : "#334155"}
                            />
                            {/* Số buồng vắt hiển thị mỗi 6 buồng */}
                            {isMainStall && (
                              <text
                                x={920 + 137 * Math.cos(rad)}
                                y={184 + 137 * Math.sin(rad) + 2}
                                textAnchor="middle"
                                fill={isLight ? "#475569" : "#94a3b8"}
                                fontSize="6"
                                fontFamily="monospace"
                                fontWeight="700"
                              >
                                #{i === 0 ? '72' : (i < 10 ? `0${i}` : `${i}`)}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Mũi tên chỉ hướng quay thuận chiều kim đồng hồ */}
                      <path
                        d="M 920 38 A 146 146 0 0 1 1066 184"
                        fill="none"
                        stroke={isLight ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.7)"}
                        strokeWidth="1.8"
                        strokeDasharray="6 4"
                      />
                      <polygon points="1066,184 1061,173 1071,173" fill={isLight ? "#334155" : "#ffffff"} />
                      <text x="1005" y="100" fill={isLight ? "#334155" : "#ffffff"} fontSize="7.5" fontWeight="700" fontFamily="monospace">
                        ⟳ QUAY THUẬN (10.5P/VÒNG)
                      </text>

                      {/* Badge Tên Mâm Xoay */}
                      <rect x="665" y="24" width="235" height="18" rx="4" fill={isLight ? "#f1f5f9" : "#181d28"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="0.8" />
                      <text x="675" y="37" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="8" fontWeight="800">
                        MÂM XOAY 72 CHỖ · DELAVAL PR3100HD
                      </text>

                      {/* =============================================== */}
                      {/* KHU 4: HỐ THAO TÁC TRUNG TÂM (OPERATOR PIT SÂU -1.2M) */}
                      {/* =============================================== */}
                      {/* Lòng hố nhân công */}
                      <circle cx="920" cy="184" r="94" fill={isLight ? "#f8fafc" : "#090c12"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.22)"} strokeWidth="1.5" />
                      
                      {/* Vòng ống thu hồi sữa chân không Inox 316L */}
                      <circle cx="920" cy="184" r="76" fill="none" stroke={isLight ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.4)"} strokeWidth="1.4" strokeDasharray="6 3" />
                      
                      <text x="920" y="125" textAnchor="middle" fill={isLight ? "#475569" : "#64748b"} fontSize="7.5" fontWeight="700" fontFamily="monospace">
                        HỐ THAO TÁC TRUNG TÂM (SÂU -1.2M)
                      </text>

                      {/* Trạm 1: Kỹ thuật viên chuẩn bị bầu vú (Teat Prep) */}
                      <g transform="translate(805, 172)">
                        <rect width="28" height="24" rx="3" fill={isLight ? "#f1f5f9" : "#1e2430"} stroke={isLight ? "#cbd5e1" : "#64748b"} strokeWidth="1" />
                        <text x="14" y="11" textAnchor="middle" fill={isLight ? "#0f172a" : "#f1f5f9"} fontSize="6.5" fontWeight="700">PREP</text>
                        <text x="14" y="20" textAnchor="middle" fill={isLight ? "#475569" : "#94a3b8"} fontSize="5.5">VỆ SINH VÚ</text>
                      </g>

                      {/* Trạm 2: Kỹ thuật viên gắn giác hút (Cluster Attachment) */}
                      {/* Cụm thiết bị gắn giác hút */}
                      <g transform="translate(845, 172)">
                        <rect width="28" height="24" rx="3" fill={isLight ? "#f1f5f9" : "#141822"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.25)"} strokeWidth="1" />
                        <text x="14" y="11" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="6.5" fontWeight="700">ATTACH</text>
                        <text x="14" y="20" textAnchor="middle" fill={isLight ? "#475569" : "#94a3b8"} fontSize="5.5">GẮN CỐC</text>
                      </g>

                      {/* Màn hình cảm ứng giám sát vắt sữa */}
                      <rect x="895" y="174" width="24" height="20" rx="3" fill={isLight ? "#f1f5f9" : "#141822"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.3)"} strokeWidth="1.2" />
                      <circle cx="907" cy="181" r="2.5" fill={isLight ? "#0f172a" : "#ffffff"} />
                      <text x="907" y="191" textAnchor="middle" fill={isLight ? "#475569" : "#cbd5e1"} fontSize="5.5" fontWeight="800">TOUCH</text>

                      {/* Đầu vòi xịt sát trùng sau vắt (Post-Dipping) */}
                      <g transform="translate(980, 215)">
                        <path d="M 0 0 L 15 10" fill="none" stroke={isLight ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.4)"} strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="15" cy="10" r="3.5" fill={isLight ? "#334155" : "#ffffff"} />
                        <text x="22" y="13" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="6.5" fontWeight="700">POST-DIP</text>
                      </g>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 5: HÀNH LANG LỐI RA & SOI DÁNG ĐI AI (POSE)   */}
                    {/* ================================================= */}
                    <g>
                      <rect x="1100" y="150" width="540" height="195" rx="6" fill={isLight ? "#f8fafc" : "#0d1017"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.14)"} strokeWidth="1" />
                      
                      {/* Header Badge */}
                      <rect x="1175" y="156" width="330" height="18" rx="4" fill={isLight ? "#f1f5f9" : "#181c26"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="0.8" />
                      <text x="1185" y="168" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="8.5" fontWeight="800">
                        HÀNH LANG LỐI RA · SOI DÁNG ĐI AI (POSE GAIT 18-KEYPOINTS)
                      </text>

                      {/* Cầu dốc bước xuống từ mâm xoay */}
                      <path d="M 1065 195 L 1105 195 L 1105 240 L 1065 240 Z" fill={isLight ? "#e2e8f0" : "#141722"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="1" />
                      <text x="1085" y="220" textAnchor="middle" fill={isLight ? "#475569" : "#94a3b8"} fontSize="6.5" fontWeight="700">RAMP RA</text>

                      {/* Vị trí Camera AI Soi Dáng Đi */}
                      <rect x="1118" y="202" width="55" height="36" rx="3" fill={isLight ? "#f1f5f9" : "#181d2a"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.3)"} strokeWidth="1" />
                      <text x="1145" y="218" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7" fontWeight="800" fontFamily="monospace">AI GAIT</text>
                      <text x="1145" y="228" textAnchor="middle" fill={isLight ? "#475569" : "#94a3b8"} fontSize="6">POSE 18-KP</text>

                      {/* Trục chính: Bò khỏe đi qua Hố nhúng móng về Chuồng Nuôi */}
                      <line x1="1175" y1="220" x2="1620" y2="220" stroke={isLight ? "#94a3b8" : "rgba(255,255,255,0.25)"} strokeWidth="2.5" />
                      
                      {/* Hố nhúng móng khử trùng chăm sóc chân */}
                      <rect x="1225" y="205" width="180" height="30" rx="4" fill={isLight ? "#f1f5f9" : "#121622"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="1" />
                      <text x="1315" y="223" textAnchor="middle" fill={isLight ? "#1e293b" : "#cbd5e1"} fontSize="7.5" fontWeight="700">
                        HỐ NHÚNG MÓNG KHỬ TRÙNG (CHĂM SÓC GUỐC)
                      </text>
                      <text x="1510" y="224" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="8" fontWeight="800">▶ VỀ CHUỒNG NUÔI</text>

                      {/* Lối rẽ riêng vào Khu Khám Thú Y & Chăm Sóc Móng T-02 */}
                      <path d="M 1195 205 L 1235 178 L 1400 178" fill="none" stroke={isLight ? "#64748b" : "rgba(255,255,255,0.4)"} strokeWidth="1.5" strokeDasharray="4 2" />
                      <rect x="1255" y="168" width="220" height="18" rx="3" fill={isLight ? "#f1f5f9" : "#1a1e28"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.25)"} strokeWidth="0.8" />
                      <text x="1265" y="180" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7.5" fontWeight="700">
                        ▶ LỐI RẼ: KHU KHÁM THÚ Y & GỌT MÓNG T-02
                      </text>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 6: KHU VỰC CÁCH LY THÚ Y & KIỂM TRA MÓNG T-02 */}
                    {/* ================================================= */}
                    <g>
                      <rect x="1100" y="22" width="540" height="120" rx="6" fill={isLight ? "#f8fafc" : "#0b0e14"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="1.2" />
                      
                      {/* Header Badge */}
                      <rect x="1110" y="26" width="260" height="18" rx="4" fill={isLight ? "#f1f5f9" : "#181d28"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="0.8" />
                      <text x="1120" y="38" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="8" fontWeight="800">
                        KHU CÁCH LY THÚ Y & KIỂM TRA MÓNG T-02
                      </text>

                      {/* Ô Khám Thú Y #1 (Chuyên gọt móng & điều trị chân) */}
                      <g transform="translate(1130, 52)">
                        <rect width="180" height="68" rx="6" fill={isLight ? "#ffffff" : "#141822"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="1" />
                        <rect x="10" y="8" width="90" height="18" rx="3" fill={isLight ? "#f1f5f9" : "#1c2230"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="0.8" />
                        <text x="55" y="20" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7" fontWeight="700">Ô KHÁM #1 · GỌT MÓNG</text>
                        <text x="15" y="42" fill={isLight ? "#1e293b" : "#cbd5e1"} fontSize="7.5" fontWeight="600">Bò #VN-8842 (Gait 3.8)</text>
                        <text x="15" y="55" fill={isLight ? "#475569" : "#94a3b8"} fontSize="6.5" fontFamily="monospace">Đang chờ xử lý chân sau phải</text>
                      </g>

                      {/* Ô Khám Thú Y #2 (Theo dõi thể trạng & phục hồi) */}
                      <g transform="translate(1330, 52)">
                        <rect width="180" height="68" rx="6" fill={isLight ? "#ffffff" : "#141822"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="1" />
                        <rect x="10" y="8" width="105" height="18" rx="3" fill={isLight ? "#f1f5f9" : "#1c2230"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)"} strokeWidth="0.8" />
                        <text x="62" y="20" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="7" fontWeight="700">Ô KHÁM #2 · PHỤC HỒI</text>
                        <text x="15" y="42" fill={isLight ? "#1e293b" : "#cbd5e1"} fontSize="7.5" fontWeight="600">Đệm cát dưỡng chân</text>
                        <text x="15" y="55" fill={isLight ? "#475569" : "#94a3b8"} fontSize="6.5" fontFamily="monospace">Giám sát camera 24/7</text>
                      </g>

                      {/* Trạm dụng cụ & Bàn gióng cố định thú y */}
                      <g transform="translate(1530, 52)">
                        <rect width="90" height="68" rx="6" fill={isLight ? "#ffffff" : "#141822"} stroke={isLight ? "#cbd5e1" : "rgba(255,255,255,0.18)"} strokeWidth="1" />
                        <text x="45" y="25" textAnchor="middle" fill={isLight ? "#1e293b" : "#cbd5e1"} fontSize="7" fontWeight="700">BÀN GIÓNG</text>
                        <text x="45" y="38" textAnchor="middle" fill={isLight ? "#475569" : "#94a3b8"} fontSize="6.5">CỐ ĐỊNH BÒ</text>
                        <text x="45" y="54" textAnchor="middle" fill={isLight ? "#64748b" : "#64748b"} fontSize="6">THÚ Y CA 1</text>
                      </g>
                    </g>
{/* ================================================= */}
                    {/* KHU VỰC TƯƠNG TÁC RÊ CHUỘT (HITBOXES CHUỒNG VẮT)   */}
                    {/* ================================================= */}
                    {/* Hitbox 1: Sân chờ & Cổng dồn đàn */}
                    <rect
                      x="25"
                      y="22"
                      width="460"
                      height="325"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[0])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 2: Lối vào & Ăng-ten RFID */}
                    <rect
                      x="495"
                      y="145"
                      width="160"
                      height="110"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 3: Mâm xoay 72 buồng */}
                    <circle
                      cx="920"
                      cy="184"
                      r="156"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[2])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 4: Hố nhân công trung tâm */}
                    <circle
                      cx="920"
                      cy="184"
                      r="94"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[3])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 5: Lối ra & Soi dáng đi AI */}
                    <rect
                      x="1100"
                      y="150"
                      width="540"
                      height="195"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[4])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 6: Khu cách ly thú y T-02 */}
                    <rect
                      x="1100"
                      y="22"
                      width="540"
                      height="120"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[5])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />

                    {/* ==================================================== */}
                    {/* RED GLASS LAYER: PHÂN TÁCH LÀM 2 LỚP - NỀN SÀN Ở DƯỚI, THẺ BADGE Ở TRÊN CÙNG */}
                    {/* Triệt tiêu 100% hiện tượng khối đỏ/cam đè lên thẻ cảnh báo vàng */}
                    {/* ==================================================== */}
                    {/* LỚP 1: CÁC KHỐI PHỦ SÀN (NẰM DƯỚI, TỰ BO CUNG MÂM XOAY, CÁCH NHAU KHE HỞ 35PX) */}
                    <g id="milking-sick-floor-blocks">
                      {activeCameras.map((cam) => {
                        const cCows = getCowsForCamera(cam.id, cam.code);
                        const critCow = cCows.find(c => c.severity === 'critical');
                        const warnCow = !critCow ? cCows.find(c => c.severity === 'warning') : null;
                        const sickCow = critCow || warnCow;

                        if (!sickCow || !cam.installSpecs?.floorRect) return null;

                        const { x, y, width, height } = cam.installSpecs.floorRect;
                        const isCamSelected = selectedCam?.id === cam.id;
                        const isRotary = cam.id === 'm-cam-3' || cam.id === 'm-cam-4';

                        return (
                          <rect
                            key={`sick-floor-rect-${cam.id}`}
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            rx={6}
                            fill={critCow ? "rgba(239, 68, 68, 0.16)" : "rgba(245, 158, 11, 0.13)"}
                            stroke={critCow ? "#ef4444" : "#f59e0b"}
                            strokeWidth={isCamSelected ? 2 : 1.2}
                            strokeDasharray={isCamSelected ? "none" : "6 3"}
                            filter={isCamSelected ? (critCow ? "url(#redGlassGlowActive)" : "url(#orangeGlassGlowActive)") : "none"}
                            className={isCamSelected ? "animate-pulse" : ""}
                            clipPath={isRotary ? "url(#rotaryPlatformClip)" : undefined}
                            style={{ cursor: 'pointer' }}
                            onClick={() => {
                              setSelectedCam(cam);
                              handleSelectCow(sickCow);
                            }}
                          />
                        );
                      })}
                    </g>

                    {/* LỚP 2: THẺ CẢNH BÁO BÒ BỆNH (NẰM TRÊN CÙNG, KHÔNG BAO GIỜ BỊ KHỐI NÀO ĐÈ LÊN) */}
                    <g id="milking-sick-badges">
                      {activeCameras.map((cam) => {
                        const cCows = getCowsForCamera(cam.id, cam.code);
                        const critCow = cCows.find(c => c.severity === 'critical');
                        const warnCow = !critCow ? cCows.find(c => c.severity === 'warning') : null;
                        const sickCow = critCow || warnCow;

                        if (!sickCow || !cam.installSpecs?.floorRect) return null;

                        const isCamSelected = selectedCam?.id === cam.id;
                        const fixedPos = MILKING_ALERT_BADGE_POS[cam.id];
                        const badgeX = fixedPos?.x ?? cam.installSpecs?.alertBadgePos?.x ?? (cam.installSpecs.floorRect.x + cam.installSpecs.floorRect.width / 2);
                        const badgeY = fixedPos?.y ?? cam.installSpecs?.alertBadgePos?.y ?? (cam.installSpecs.floorRect.y + cam.installSpecs.floorRect.height / 2);

                        const shortCondition = sickCow.conditionType === 'mastitis'
                          ? 'VIÊM VÚ'
                          : sickCow.conditionType === 'lameness'
                          ? 'MÓNG GUỐC'
                          : 'BỆNH';

                        return (
                          <g
                            key={`sick-badge-${cam.id}`}
                            transform={`translate(${badgeX}, ${badgeY})`}
                            className="cursor-pointer transition-all duration-200"
                            onClick={() => {
                              setSelectedCam(cam);
                              handleSelectCow(sickCow);
                            }}
                          >
                            <rect
                              x="-73"
                              y="-10"
                              width="146"
                              height="20"
                              rx="10"
                              fill={critCow ? "rgba(220, 38, 38, 0.96)" : "rgba(217, 119, 6, 0.96)"}
                              stroke={critCow ? "#fca5a5" : "#fde68a"}
                              strokeWidth="1.2"
                              filter="drop-shadow(0 3px 8px rgba(0,0,0,0.85))"
                            />
                            <circle cx="-59" cy="0" r={isCamSelected ? 3 : 2.2} fill="#ffffff" className={isCamSelected ? "animate-ping" : ""} />
                            <circle cx="-59" cy="0" r="1.8" fill="#ffffff" />
                            <text
                              x="6"
                              y="3"
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="8"
                              fontWeight="800"
                              fontFamily="monospace"
                            >
                              ⚠️ BÒ #${sickCow.id} (${shortCondition})
                            </text>
                          </g>
                        );
                      })}
                    </g>

                    {/* ================================================= */}
                    {/* GLASS HIGHLIGHT NỔI KHỐI KHI RÊ CHUỘT (MILKING)  */}
                    {/* ================================================= */}
                    {hoveredZone && hoveredZone.barnType === 'milking' && (
                      <g pointerEvents="none" className="transition-all duration-150">
                        {hoveredZone.id === 'holding_yard' && (
                          <rect
                            x="25"
                            y="22"
                            width="460"
                            height="325"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'entry_rfid' && (
                          <rect
                            x="495"
                            y="145"
                            width="160"
                            height="110"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'rotary_platform' && (
                          <circle
                            cx="920"
                            cy="184"
                            r="156"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'operator_pit' && (
                          <circle
                            cx="920"
                            cy="184"
                            r="94"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {(hoveredZone.id === 'drafting_gates' || hoveredZone.id === 'gait_inspection') && (
                          <rect
                            x="1100"
                            y="150"
                            width="540"
                            height="195"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {(hoveredZone.id === 'milk_tank_room' || hoveredZone.id === 'vet_quarantine') && (
                          <rect
                            x="1100"
                            y="22"
                            width="540"
                            height="120"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                      </g>
                    )}
                  </g>
                )}

                {/* ==================================================== */}
                {/* LAYER A: LƯỚI PHỦ SÓNG TOÀN BỘ 16 CAMERA (KHI BẬT)   */}
                {/* ==================================================== */}
                {showAllCoverage && (
                  <g pointerEvents="none" className="transition-all duration-200" clipPath="url(#barnBoundsClip)">
                    {activeCameras.map((cam, idx) => {
                      const rect = cam.installSpecs?.floorRect;
                      const isOdd = idx % 2 === 1;
                      const strokeColor = isOdd ? 'rgba(255, 255, 255, 0.35)' : 'rgba(200, 200, 200, 0.22)';
                      const fillColor = isOdd ? 'rgba(255, 255, 255, 0.05)' : 'rgba(200, 200, 200, 0.03)';
                      return (
                        <g key={`cov-all-${cam.id}`}>
                          {rect && (
                            <rect
                              x={rect.x}
                              y={rect.y}
                              width={rect.width}
                              height={rect.height}
                              rx="3"
                              fill={fillColor}
                              stroke={strokeColor}
                              strokeWidth="0.9"
                              strokeDasharray="4 3"
                            />
                          )}
                          <path
                            d={getClippedFrustumPath(cam)}
                            fill={fillColor}
                            stroke={strokeColor}
                            strokeWidth="0.9"
                          />
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* ==================================================== */}
                {/* LAYER B: VÙNG BAO PHỦ & NÓN QUANG HỌC KHI RÊ CHUỘT   */}
                {/* ==================================================== */}
                {hoveredCam && (
                  <g pointerEvents="none" className="transition-all duration-150" clipPath="url(#barnBoundsClip)">
                    {/* 1. Khung diện tích mặt sàn bao phủ trọn vẹn khu vực (floorRect) */}
                    {hoveredCam.installSpecs?.floorRect && (
                      <rect
                        x={hoveredCam.installSpecs.floorRect.x}
                        y={hoveredCam.installSpecs.floorRect.y}
                        width={hoveredCam.installSpecs.floorRect.width}
                        height={hoveredCam.installSpecs.floorRect.height}
                        rx="4"
                        fill="rgba(255, 255, 255, 0.04)"
                        stroke="rgba(255, 255, 255, 0.5)"
                        strokeWidth="1.5"
                        strokeDasharray="5 3"
                      />
                    )}

                    {/* 2. Chùm tia quang học Frustum khớp chuẩn góc xoay ống kính */}
                    <path
                      d={getClippedFrustumPath(hoveredCam)}
                      fill="url(#fovGlow)"
                      stroke="#ffffff"
                      strokeWidth="1.6"
                    />

                    {/* 3. Trục tâm quang học (Optical Axis Vector) */}
                    {(() => {
                      const rad = (hoveredCam.pos2d.dirAngle * Math.PI) / 180;
                      const rect = hoveredCam.installSpecs?.floorRect;
                      const len = barnType === 'housing'
                        ? (rect ? Math.min(rect.width * 0.85, 380) : 320)
                        : 160;
                      const tx = hoveredCam.pos2d.x + len * Math.cos(rad);
                      const ty = hoveredCam.pos2d.y + len * Math.sin(rad);
                      return (
                        <g>
                          <line
                            x1={hoveredCam.pos2d.x}
                            y1={hoveredCam.pos2d.y}
                            x2={tx}
                            y2={ty}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                          <circle cx={tx} cy={ty} r="3" fill="#ffffff" />
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* ==================================================== */}
                {/* CAMERA CCTV NODES LAYER (HÌNH CAM THỰC TẾ + GÓC XOAY)*/}
                {/* ==================================================== */}
                {activeCameras.map((cam) => {
                  const isHovered = hoveredCam?.id === cam.id;
                  const isSelected = selectedCam?.id === cam.id;
                  return (
                    <g
                      key={cam.id}
                      transform={`translate(${cam.pos2d.x}, ${cam.pos2d.y})`}
                      onMouseEnter={() => setHoveredCam(cam)}
                      onMouseLeave={() => setHoveredCam(null)}
                      onClick={() => {
                        setSelectedCam(cam);
                        const camCows = getCowsForCamera(cam.id, cam.code);
                        if (camCows.length > 0) {
                          const priority = camCows.find(c => c.severity === 'critical') || camCows.find(c => c.severity === 'warning') || camCows[0];
                          setSelectedCowId(priority.id);
                        }
                      }}
                      className="cursor-pointer group"
                    >
                      {/* Vùng cảm ứng chuột mở rộng */}
                      <circle r="26" fill="transparent" />

                      {/* Radar beacon when selected */}
                      {isSelected && (
                        <>
                          <circle
                            r="32"
                            fill="rgba(255, 255, 255, 0.10)"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                            className="animate-spin"
                          />
                          <circle r="3.5" fill="#ffffff" className="animate-pulse" />
                        </>
                      )}

                      {/* Pulse ring on hover */}
                      {isHovered && !isSelected && (
                        <circle
                          r="28"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          className="animate-ping"
                          opacity="0.4"
                        />
                      )}

                      {/* 1. Chân đế gắn cột thép / dầm nóc */}
                      <circle
                        r="6.5"
                        fill={isLight ? "#e2e8f0" : "#1a1a1a"}
                        stroke={isLight ? "#94a3b8" : "#525252"}
                        strokeWidth="1.4"
                      />
                      <circle cx="-3" cy="-3" r="0.8" fill={isLight ? "#64748b" : "#888888"} />
                      <circle cx="3" cy="-3" r="0.8" fill={isLight ? "#64748b" : "#888888"} />
                      <circle cx="0" cy="3.5" r="0.8" fill={isLight ? "#64748b" : "#888888"} />
                      <circle
                        r="2.8"
                        fill={isLight ? "#cbd5e1" : "#2c2c2c"}
                        stroke={isLight ? "#64748b" : "#999999"}
                        strokeWidth="0.8"
                      />

                      {/* 2. Cụm thân camera an ninh công nghiệp (Rotated by dirAngle - Đối xứng Top-down) */}
                      <g transform={`rotate(${cam.pos2d.dirAngle})`}>
                        {/* Khớp xoay chân đế */}
                        <rect
                          x="3"
                          y="-2"
                          width="6"
                          height="4"
                          rx="1"
                          fill={isLight ? "#cbd5e1" : "#4a4a4a"}
                        />

                        {/* Thân camera hình trụ bo viền kỹ thuật (Đối xứng qua trục Y=0) */}
                        <rect
                          x="8"
                          y="-6.5"
                          width="22"
                          height="13"
                          rx="2"
                          fill={isHovered ? (isLight ? "#ffffff" : "#2b2b2b") : (isLight ? "#f8fafc" : "#171717")}
                          stroke={isHovered ? (isLight ? "#0f172a" : "#ffffff") : (isLight ? "#94a3b8" : "#6e6e6e")}
                          strokeWidth="1.2"
                          filter={isLight ? "drop-shadow(0 2px 4px rgba(0,0,0,0.15))" : "drop-shadow(0 3px 6px rgba(0,0,0,0.9))"}
                        />

                        {/* Vành bảo vệ phía ngoài đối xứng */}
                        <rect
                          x="14"
                          y="-7.5"
                          width="16"
                          height="15"
                          rx="1.5"
                          fill="none"
                          stroke={isHovered ? (isLight ? "#0f172a" : "#ffffff") : (isLight ? "#cbd5e1" : "#444444")}
                          strokeWidth="0.8"
                        />

                        {/* Vành mặt kính ống kính phía trước */}
                        <rect
                          x="30"
                          y="-5.5"
                          width="3.5"
                          height="11"
                          rx="1.2"
                          fill={isLight ? "#334155" : "#0a0a0a"}
                          stroke={isHovered ? (isLight ? "#0f172a" : "#ffffff") : (isLight ? "#64748b" : "#555555")}
                          strokeWidth="0.9"
                        />

                        {/* Thấu kính quang học trung tâm */}
                        <circle
                          cx="33.5"
                          cy="0"
                          r="2.6"
                          fill={isLight ? "#0f172a" : "#080808"}
                          stroke={isLight ? "#475569" : "#333333"}
                          strokeWidth="0.7"
                        />
                        <circle
                          cx="33.5"
                          cy="0"
                          r="1.4"
                          fill={isLight ? "#1e293b" : "#181818"}
                        />

                        {/* Đèn LED hồng ngoại nhìn đêm đối xứng */}
                        <circle cx="32.5" cy="-3.5" r="0.6" fill={isLight ? "#64748b" : "#888888"} opacity="0.9" />
                        <circle cx="32.5" cy="3.5" r="0.6" fill={isLight ? "#64748b" : "#888888"} opacity="0.9" />

                        {/* Đèn LED báo trạng thái nguồn & kết nối */}
                        <circle
                          cx="13"
                          cy="0"
                          r="1.4"
                          fill={cam.status === 'offline' || cam.status === 'error' ? "#ef4444" : "#10b981"}
                          filter={cam.status === 'offline' || cam.status === 'error' ? "url(#redLedGlow)" : "url(#greenLedGlow)"}
                        />
                      </g>

                      {/* 3. Tag nhãn Camera gọn gàng: Chấm Xanh khi kết nối ổn định, Chấm Đỏ khi mất kết nối/lỗi */}
                      {(() => {
                        const isVertical = cam.pos2d.dirAngle === 90 || cam.pos2d.dirAngle === 270;
                        let tagOffsetX = 0;
                        let tagOffsetY = -18;
                        if (isVertical) {
                          tagOffsetX = 24;
                          tagOffsetY = 0;
                        } else if (cam.code === 'CAM V-05' || cam.id === 'm-cam-5') {
                          tagOffsetX = 12;
                          tagOffsetY = -18;
                        } else if (cam.code === 'CAM V-02' || cam.id === 'm-cam-2') {
                          tagOffsetX = 0;
                          tagOffsetY = -18;
                        } else {
                          const isPointingWest = cam.pos2d.dirAngle > 90 && cam.pos2d.dirAngle < 270;
                          tagOffsetX = isPointingWest ? 20 : -20;
                          tagOffsetY = cam.pos2d.y < 50 ? 18 : -18;
                        }
                        const isCamError = cam.status === 'offline' || cam.status === 'error';
                        const dotColor = isCamError ? "#ef4444" : "#10b981";

                        return (
                          <g transform={`translate(${tagOffsetX}, ${tagOffsetY})`}>
                            <rect
                              x="-23"
                              y="-8.5"
                              width="46"
                              height="17"
                              rx="8.5"
                              fill={isSelected ? (isLight ? "#e2e8f0" : "#38383e") : isHovered ? (isLight ? "#f1f5f9" : "#25262c") : (isLight ? "#ffffff" : "#131418")}
                              stroke={isSelected ? (isLight ? "#475569" : "#71717a") : isHovered ? (isLight ? "#94a3b8" : "rgba(255,255,255,0.4)") : (isLight ? "#cbd5e1" : "rgba(255,255,255,0.2)")}
                              strokeWidth={isSelected ? 2 : isHovered ? 1.5 : 1.1}
                              filter="drop-shadow(0 3px 6px rgba(0,0,0,0.9))"
                            />
                            {/* Vòng hào quang phát sáng của chấm trạng thái kết nối */}
                            <circle
                              cx="-14"
                              cy="0"
                              r={isCamError ? "5" : "4"}
                              fill={dotColor}
                              opacity={isCamError ? "0.45" : "0.25"}
                              className={isCamError ? "animate-ping" : "animate-pulse"}
                            />
                            {/* Chấm tròn trạng thái kết nối: XANH nếu ổn định, ĐỎ nếu mất kết nối/lỗi */}
                            <circle
                              cx="-14"
                              cy="0"
                              r="2.3"
                              fill={dotColor}
                            />
                            <text
                              x="3.5"
                              y="3"
                              textAnchor="middle"
                              fill={isSelected ? (isLight ? "#0f172a" : "#ffffff") : (isLight ? "#1e293b" : "#f1f5f9")}
                              fontSize="9"
                              fontWeight="800"
                              fontFamily="monospace"
                              letterSpacing="0.4px"
                            >
                              {cam.code}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>
            </div>

          {/* Thanh trạng thái nhỏ ở đáy sơ đồ 2D */}
          <div className={`px-3 py-1 ${isLight ? "bg-slate-50 border-t border-slate-200 text-slate-600" : "bg-[#131418] border-t border-[#24252a] text-neutral-400"} flex items-center justify-between text-[11px] font-mono shrink-0`}>
            <div className="flex items-center gap-2 truncate">
              {hoveredZone ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                  <span className="text-white font-bold uppercase">{hoveredZone.name}</span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-neutral-300 truncate">{hoveredZone.dimensions}</span>
                </>
              ) : hoveredCam ? (
                <>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${hoveredCam.status === 'offline' || hoveredCam.status === 'error' ? 'bg-rose-500 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
                  <span className="text-white font-bold">{hoveredCam.code}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${hoveredCam.status === 'offline' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : hoveredCam.status === 'error' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'}`}>
                    {hoveredCam.status === 'offline' ? 'MẤT KẾT NỐI (OFFLINE)' : hoveredCam.status === 'error' ? 'LỖI RTSP TIMEOUT' : 'KẾT NỐI ỔN ĐỊNH'}
                  </span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-white font-sans">{hoveredCam.name}</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-neutral-400 truncate">{hoveredCam.installSpecs?.mountHeight} · Chúc {hoveredCam.installSpecs?.tiltAngle} · Phủ {hoveredCam.installSpecs?.coverageDim}</span>
                </>
              ) : selectedCam ? (
                <>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${selectedCam.status === 'offline' || selectedCam.status === 'error' ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`} />
                  <span className="text-neutral-300">Đang chọn: <strong className="text-white font-mono">{selectedCam.code}</strong> ({selectedCam.name})</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ml-1 font-mono ${selectedCam.status === 'offline' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : selectedCam.status === 'error' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'}`}>
                    {selectedCam.status === 'offline' ? 'OFFLINE' : selectedCam.status === 'error' ? 'LỖI RTSP' : 'ONLINE 100%'}
                  </span>
                  <span className="text-neutral-600 hidden sm:inline">|</span>
                  <span className="text-neutral-500 text-[10.5px] hidden sm:inline">Click vào camera khác trên sơ đồ để chuyển góc quan sát</span>
                </>
              ) : null}
            </div>
            <span className="text-neutral-500 text-[10px] hidden md:inline shrink-0">
              {activeCameras.length} CAMERA AI · HÀNH LANG ĂN & MÁNG NƯỚC CROSSOVER
            </span>
          </div>

        </div>

        {/* ========================================================== */}
        {/* KHỐI DƯỚI: 3 CỘT GIÁM SÁT THỜI GIAN THỰC & CHẨN ĐOÁN LÂM SÀNG */}
        {/* ========================================================== */}
        <div className="w-full grid grid-cols-12 gap-2.5 pb-2 shrink-0">
          
          {/* CỘT 1: DƯỚI TRÁI - CAMERA TRỰC TIẾP (4 COLS) */}
          <div className={`col-span-12 lg:col-span-4 min-h-[460px] h-auto ${isLight ? "bg-white border-slate-200" : "bg-[#111215] border-[#24252a]"} rounded-xl border shadow-lg flex flex-col overflow-hidden`}>
            {/* Header Cột Trái */}
            <div className={`px-3 py-2 ${isLight ? "bg-slate-50 border-b border-slate-200 text-slate-900" : "bg-[#141519] border-b border-[#24252a] text-white"} flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${selectedCam.status === 'offline' || selectedCam.status === 'error' ? 'bg-rose-500 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
                <span className={`text-xs font-bold font-mono uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                  {selectedCam.code}: {selectedCam.name}
                </span>
                {(selectedCam.status === 'offline' || selectedCam.status === 'error') && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[9.5px] font-mono font-bold">
                    {selectedCam.status === 'offline' ? 'OFFLINE' : 'LỖI RTSP'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${isLight ? "bg-slate-200 text-slate-800 border-slate-300" : "bg-white/10 text-neutral-300 border-white/10"}`}>
                  CAM GỐC (RAW RTSP)
                </span>
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-1 rounded bg-[#1e1e24] text-neutral-400 hover:text-white cursor-pointer transition-colors"
                  title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-200">
                  {aiConfig.imgsz}P · {aiConfig.turboMode ? '60FPS' : '30FPS'}
                </span>
              </div>
            </div>

              {/* Video Player chuẩn CCTV công nghiệp với Overlay Bounding Box tương tác */}
              <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[220px]">
                {(selectedCam.streamUrl?.includes(':8090') || selectedCam.id === 'real-broadcast-cam') ? (
                  <img
                    src="http://localhost:8090/video_feed"
                    alt="Live AI Stream"
                    className="w-full h-full object-contain"
                  />
                ) : (
                <video
                  ref={mainCamVideoRef}
                  key={selectedCam.id + selectedCam.streamUrl}
                  src={selectedCam.streamUrl}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  onTimeUpdate={(e) => {
                    const t = e.currentTarget.currentTime;
                    setAiVideoTime(t);
                    // Đồng bộ thời gian phát chuẩn khung hình với luồng AI ở Cột 3
                    if (aiVideoRef.current && Math.abs(aiVideoRef.current.currentTime - t) > 0.3) {
                      aiVideoRef.current.currentTime = t;
                    }
                  }}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    aiConfig.viewMode === 'black_canvas' ? 'filter contrast-125 brightness-90' : 'opacity-100'
                  }`}
                />
                )}

              {/* Offline Overlay if Camera Disconnected */}
              {(selectedCam.status === 'offline' || selectedCam.status === 'error') && (
                <div className="absolute inset-0 z-30 bg-[#0d0e12]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/40 flex items-center justify-center mb-3">
                    <span className="w-4 h-4 rounded-full bg-rose-500 animate-ping" />
                  </div>
                  <span className="text-rose-400 font-mono font-bold text-sm tracking-wider uppercase mb-1">
                    {selectedCam.status === 'offline' ? 'MẤT KẾT NỐI CAMERA (OFFLINE)' : 'LỖI TÍN HIỆU RTSP TIMEOUT'}
                  </span>
                  <span className="text-neutral-400 text-xs max-w-sm font-sans mb-4">
                    {selectedCam.status === 'offline' 
                      ? `Camera ${selectedCam.code} mất tín hiệu cấp nguồn PoE. Vui lòng kiểm tra switch hoặc cáp mạng Cat6.`
                      : `Camera ${selectedCam.code} không phản hồi gói tin luồng video. Vui lòng thử khởi động lại kết nối.`}
                  </span>
                  <button
                    onClick={() => showActionToast(`Đang gửi tín hiệu Ping kiểm tra lại Camera ${selectedCam.code}...`)}
                    className="px-4 py-1.5 rounded-lg bg-[#25262c] hover:bg-[#34353c] border border-[#71717a] text-white text-xs font-mono font-bold transition-all shadow cursor-pointer"
                  >
                    🔄 THỬ KẾT NỐI LẠI (PING RECONNECT)
                  </button>
                </div>
              )}

              {/* HUD Header Overlay */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-10">
                <div className={`px-2 py-0.5 rounded backdrop-blur border text-[10px] font-mono flex items-center gap-1.5 shadow-sm ${
                  isLight ? "bg-white/95 border-slate-300 text-slate-800 font-bold" : "bg-black/80 border-white/10 text-white"
                }`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>RTSP LIVE · LUỒNG CAMERA GỐC (RAW FEED)</span>
                </div>
                <div className={`px-2 py-0.5 rounded backdrop-blur border text-[10px] font-mono ${
                  isLight ? "bg-white/95 border-slate-300 text-slate-700 font-semibold" : "bg-black/80 border-white/10 text-neutral-300"
                }`}>
                  CAMERA THỰC TẾ · KHÔNG VẼ AI
                </div>
              </div>

              {/* Clean Camera View: AI bounding boxes rendered directly on video stream */}
              {/* Invisible click targets so user can click on any cow directly to zoom Column 3 */}
              {cowsInCam.map((cow) => (
                <div
                  key={cow.id}
                  onClick={() => handleSelectCow(cow)}
                  style={{
                    left: `${cow.boxCoords.x}%`,
                    top: `${cow.boxCoords.y}%`,
                    width: `${cow.boxCoords.w}%`,
                    height: `${cow.boxCoords.h}%`,
                  }}
                  className="absolute cursor-pointer z-10 hover:ring-1 hover:ring-emerald-400/50 rounded"
                  title={`Click để soi phóng to Bò #${cow.id} (${cow.conditionTitle})`}
                />
              ))}

            </div>

            {/* Dải chuyển nhanh 16 Camera (Loại bỏ hoàn toàn scrollbar ngang thô) */}
            <div ref={camStripRef} className={`p-2 ${isLight ? "bg-slate-50 border-t border-slate-200" : "bg-[#131418] border-t border-[#24252a]"} flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0`}>
              <span className="text-[10px] font-mono text-neutral-400 shrink-0 font-bold mr-0.5">
                CAM:
              </span>
              {activeCameras.map((c) => {
                const isCurrent = selectedCam.id === c.id;
                const cCows = getCowsForCamera(c.id, c.code);
                const hasCrit = cCows.some(cow => cow.severity === 'critical');
                const hasWarn = cCows.some(cow => cow.severity === 'warning');

                return (
                  <button
                    key={c.id}
                    data-selected={isCurrent}
                    onClick={() => {
                      setSelectedCam(c);
                      const cows = getCowsForCamera(c.id, c.code);
                      if (cows.length > 0) {
                        const priority = cows.find(cow => cow.severity === 'critical') || cows.find(cow => cow.severity === 'warning') || cows[0];
                        handleSelectCow(priority);
                      }
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-md ring-1 ring-emerald-500/20' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                    }`}
                    title={`${c.code}: ${c.name}`}
                  >
                    {/* Chấm kết nối camera: XANH nếu ổn định, ĐỎ nếu mất kết nối/lỗi */}
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      c.status === 'offline' || c.status === 'error'
                        ? 'bg-rose-500 animate-ping'
                        : 'bg-emerald-500 shadow-[0_0_5px_#10b981]'
                    }`} />
                    <span>{c.code}</span>
                    {hasCrit && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse ml-0.5" title="Có bò bệnh" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CỘT 2: DƯỚI GIỮA - THỐNG KÊ & DANH SÁCH BÒ TRONG CAM (4 COLS) */}
          <div className={`col-span-12 lg:col-span-4 min-h-[460px] h-auto ${isLight ? "bg-white border-slate-200" : "bg-[#111215] border-[#24252a]"} rounded-xl border shadow-lg flex flex-col overflow-hidden`}>
            {/* Header Cột Giữa */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "border-[#24252a] bg-[#141519] text-white"
            }`}>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold font-mono uppercase ${isLight ? "text-slate-900" : "text-white"}`}>
                  BÒ TRONG TẦM QUÉT
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isLight ? "bg-slate-200 text-slate-700" : "bg-white/10 text-neutral-300"}`}>
                  {cowsInCam.length} CON
                </span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400 truncate max-w-[150px]">
                {selectedCam.code}
              </span>
            </div>

            {/* Dải tổng hợp thông số sức khỏe trong camera */}
            <div className={`px-3 py-2 ${isLight ? "bg-slate-50/80 border-b border-slate-200" : "bg-[#0e0f12] border-b border-[#24252a]"} grid grid-cols-3 gap-2 shrink-0 text-center font-mono text-[11px]`}>
              <div className={`p-1.5 rounded ${isLight ? "bg-rose-50 border border-rose-200 text-rose-800" : "bg-rose-950/20 border border-rose-500/25"}`}>
                <div className={`text-[9.5px] uppercase font-bold ${isLight ? "text-rose-600" : "text-rose-400"}`}>BỆNH</div>
                <div className={`text-base font-bold mt-0.5 ${isLight ? "text-rose-700" : "text-rose-300"}`}>
                  {cowsInCam.filter(c => c.severity === 'critical').length}
                </div>
              </div>
              <div className={`p-1.5 rounded ${isLight ? "bg-amber-50 border border-amber-200 text-amber-800" : "bg-amber-950/20 border border-amber-500/25"}`}>
                <div className={`text-[9.5px] uppercase font-bold ${isLight ? "text-amber-600" : "text-amber-400"}`}>NGHI NGỜ</div>
                <div className={`text-base font-bold mt-0.5 ${isLight ? "text-amber-700" : "text-amber-300"}`}>
                  {cowsInCam.filter(c => c.severity === 'warning').length}
                </div>
              </div>
              <div className={`p-1.5 rounded ${isLight ? "bg-emerald-50 border border-emerald-200 text-emerald-800" : "bg-emerald-950/20 border border-emerald-500/25"}`}>
                <div className={`text-[9.5px] uppercase font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>ỔN ĐỊNH</div>
                <div className={`text-base font-bold mt-0.5 ${isLight ? "text-emerald-700" : "text-emerald-300"}`}>
                  {cowsInCam.filter(c => c.severity === 'normal').length}
                </div>
              </div>
            </div>

            {/* Danh sách cá thể bò tinh gọn, không bị cắt đứt thẻ */}
            <div className="flex-1 p-2 space-y-1.5 overflow-y-auto no-scrollbar min-h-0">
              {cowsInCam.map((cow, idx) => {
                const isTarget = activeCow?.id === cow.id;
                const codeNum = cow.codeIndex || (idx + 1);
                return (
                  <div
                    key={cow.id}
                    onClick={() => handleSelectCow(cow)}
                    className={`p-2 rounded-lg border cursor-pointer transition-all ${
                      isTarget
                        ? (isLight
                            ? 'bg-emerald-50 border-emerald-500 shadow-md translate-x-0.5 ring-2 ring-emerald-500/30 text-slate-900'
                            : 'bg-[#2a2b30] border-2 border-[#71717a] shadow-md translate-x-0.5 ring-1 ring-white/10 text-white')
                        : cow.severity === 'critical'
                        ? (isLight
                            ? 'bg-rose-50 border-rose-200 hover:bg-rose-100/60 hover:border-rose-300 text-slate-900'
                            : 'bg-[#161214] border-rose-500/30 hover:bg-[#1e1418] hover:border-rose-400/50 text-white')
                        : cow.severity === 'warning'
                        ? (isLight
                            ? 'bg-amber-50 border-amber-200 hover:bg-amber-100/60 hover:border-amber-300 text-slate-900'
                            : 'bg-[#161410] border-amber-500/30 hover:bg-[#1e1a12] hover:border-amber-400/50 text-white')
                        : (isLight
                            ? 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-900'
                            : 'bg-[#121216] border-white/[0.06] hover:bg-[#181820] hover:border-white/20 text-white')
                    }`}
                  >
                    {/* Hàng 1: Mã thứ tự (Mã 01, Mã 02...) + Mã bò + RFID + Badge phân loại */}
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-extrabold uppercase ${
                          isTarget ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-[#52525b] text-white font-bold border border-[#71717a]') : (isLight ? 'bg-slate-200 text-slate-800 font-bold' : 'bg-[#18191d] text-neutral-400 border border-[#28292f]')
                        }`}>
                          MÃ {codeNum < 10 ? `0${codeNum}` : codeNum}
                        </span>
                        <span className={`font-mono font-bold text-xs ${isLight ? "text-slate-900" : "text-white"}`}>
                          #{cow.id}
                        </span>
                        <span className="text-[9.5px] font-mono text-neutral-500">
                          {cow.rfidTag.slice(-6)}
                        </span>
                      </div>

                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                        cow.severity === 'critical'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : cow.severity === 'warning'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {cow.severity === 'critical' ? 'BỆNH' : cow.severity === 'warning' ? 'NGHI NGỜ' : 'ỔN ĐỊNH'}
                      </span>
                    </div>

                    {/* Hàng 2: Triệu chứng & thông số cốt lõi */}
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-semibold text-xs truncate pr-2 ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
                        {cow.conditionTitle}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10.5px] font-mono shrink-0">
                        <span className={cow.bodyTemp > 39.5 ? 'text-rose-400 font-bold' : 'text-neutral-300'}>{cow.bodyTemp}°C</span>
                        <span className="text-neutral-600">·</span>
                        <span className={cow.locomotionScore > 2.5 ? 'text-rose-400 font-bold' : 'text-neutral-300'}>Điểm {cow.locomotionScore}</span>
                      </div>
                    </div>

                    {/* Hàng 3: Chi tiết rút gọn & Trạng thái phóng to soi */}
                    <div className="mt-1 pt-1 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-neutral-400">
                      <span className="truncate pr-2">{cow.affectedPartLabel}</span>
                      {isTarget ? (
                        <span className="text-neutral-200 font-bold font-mono text-[9.5px] flex items-center gap-1 shrink-0">
                          <span>ĐANG XEM CHI TIẾT</span>
                          <Maximize2 className="w-2.5 h-2.5" />
                        </span>
                      ) : (
                        <span className="text-neutral-400 hover:text-white text-[9.5px] shrink-0 font-mono flex items-center gap-0.5">
                          <span>Chi tiết bệnh</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CỘT 3: DƯỚI PHẢI - CHÍNH CAMERA ĐÃ QUA XỬ LÝ AI FULL TÍNH NĂNG & THÔNG SỐ LIVE */}
          <div className={`col-span-12 lg:col-span-4 min-h-[460px] h-auto ${isLight ? "bg-white border-slate-200" : "bg-[#111215] border-[#24252a]"} rounded-xl border shadow-lg flex flex-col overflow-hidden`}>
            {/* Header Cột Phải */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "border-[#24252a] bg-[#141519] text-white"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${isCamAiActive ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                <span className={`text-xs font-bold font-mono uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                  {selectedCam.code} · THỊ GIÁC AI
                </span>
                <span className={`text-[9.5px] font-mono px-1.5 py-0.2 rounded border font-bold ${
                  isCamAiActive
                    ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {isCamAiActive ? 'DETECT 18 KHỚP' : 'AI TẮT'}
                </span>
              </div>

              {/* Action Buttons: BẬT/TẮT AI + THÔNG SỐ TOOL LIVE + CÀI ĐẶT */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* 1. Nút Bật/Tắt AI cho camera này */}
                <button
                  onClick={() => toggleCamAi(selectedCam.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    isCamAiActive
                      ? (isLight ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs' : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40 shadow-xs')
                      : (isLight ? 'bg-rose-100 hover:bg-rose-200 text-rose-800 border-rose-300' : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border-rose-500/40')
                  }`}
                  title={isCamAiActive ? `Nhấn để tắt phân tích AI cho ${selectedCam.code}` : `Nhấn để bật lại AI cho ${selectedCam.code}`}
                >
                  <Power className={`w-3 h-3 ${isCamAiActive ? (isLight ? 'text-white' : 'text-emerald-400') : 'text-rose-400'}`} />
                  <span className="hidden sm:inline">{isCamAiActive ? 'AI BẬT' : 'AI TẮT'}</span>
                </button>

                {/* 2. Nút Mở Bảng Thông Số AI Giống Tool Live */}
                <button
                  onClick={() => setShowLiveToolPanel(!showLiveToolPanel)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    showLiveToolPanel
                      ? (isLight ? 'bg-slate-900 text-white border-slate-900 shadow-xs' : 'bg-white text-black border-white font-extrabold shadow-sm')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300' : 'bg-[#1e1e24] hover:bg-[#282830] text-neutral-300 border-[#32333a]')
                  }`}
                  title="Tùy chỉnh thông số AI trực tiếp (Conf, IoU, Layers, FPS... giống Tool Live)"
                >
                  <Sliders className="w-3 h-3 text-emerald-400" />
                  <span className="hidden sm:inline">THÔNG SỐ AI</span>
                </button>

                {/* 3. Nút Cài đặt Modal chuyên sâu */}
                <button
                  onClick={() => setShowAiSettingsModal(true)}
                  className={`p-1 rounded cursor-pointer transition-colors ${
                    isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300" : "bg-[#1e1e24] hover:bg-[#282830] text-neutral-300 hover:text-white"
                  }`}
                  title="Cài đặt mô hình AI chuyên sâu & GPU"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Khung Video AI Toàn Cảnh (Chính Camera đó đã qua AI) */}
            <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[180px]">
              <video
                ref={aiVideoRef}
                key={selectedCam.id + selectedCam.streamUrl}
                src={selectedCam.streamUrl}
                autoPlay
                loop
                muted
                playsInline
                onTimeUpdate={(e) => setAiVideoTime(e.currentTarget.currentTime)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transformOrigin: `${focal.x}% ${focal.y}%`,
                  transform: `scale(${aiZoomLevel})`,
                  transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform-origin 0.25s ease-out',
                  willChange: 'transform, transform-origin'
                }}
              />

              {/* LỚP PHỦ AI SVG ĐẦY ĐỦ: Bounding Box + Khung Xương 18 Khớp + Sức Khỏe */}
              {isCamAiActive ? (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {/* Vùng Máng Ăn TMR (khi layerMask bật) */}
                  {aiConfig.layerMask && (
                    <polygon
                      points="0,78 100,78 100,100 0,100"
                      fill="rgba(16, 185, 129, 0.08)"
                      stroke="rgba(16, 185, 129, 0.35)"
                      strokeDasharray="2,2"
                      strokeWidth="0.4"
                    />
                  )}

                  {/* Vòng lặp vẽ AI cho từng con bò trong tầm quét của camera */}
                  {cowsInCam.map((cow, cIdx) => {
                    const isSelected = activeCow?.id === cow.id;
                    const { x, y, w, h } = cow.boxCoords;
                    const skel = computeCowSkeleton(cow);
                    const codeNum = cow.codeIndex || (cIdx + 1);

                    const boxColor = cow.severity === 'critical'
                      ? '#f43f5e'
                      : cow.severity === 'warning'
                      ? '#f59e0b'
                      : '#10b981';

                    const boxBg = isSelected
                      ? (cow.severity === 'critical' ? 'rgba(244,63,94,0.14)' : 'rgba(16,185,129,0.10)')
                      : 'rgba(0,0,0,0.12)';

                    return (
                      <g key={cow.id} className="transition-all duration-200">
                        {/* 1. LỚP KHUNG XƯƠNG 18 KHỚP (POSE SKELETON) */}
                        {aiConfig.layerSkeleton && (
                          <g opacity={isSelected ? 1.0 : 0.85}>
                            {/* Các đoạn xương nối 18 khớp */}
                            {skel.bones.map(([idxA, idxB], bIdx) => {
                              const pA = skel.keypoints[idxA];
                              const pB = skel.keypoints[idxB];
                              const isBoneAlert = pA.isAlert || pB.isAlert;

                              return (
                                <line
                                  key={`bone-${cow.id}-${bIdx}`}
                                  x1={`${pA.x}%`}
                                  y1={`${pA.y}%`}
                                  x2={`${pB.x}%`}
                                  y2={`${pB.y}%`}
                                  stroke={isBoneAlert ? '#f43f5e' : (isSelected ? '#34d399' : '#10b981')}
                                  strokeWidth={isBoneAlert ? '0.75' : (isSelected ? '0.55' : '0.4')}
                                  strokeLinecap="round"
                                />
                              );
                            })}

                            {/* 18 Khớp xương tròn */}
                            {skel.keypoints.map((kp) => (
                              <g key={`kp-${cow.id}-${kp.id}`}>
                                {kp.isAlert ? (
                                  <>
                                    <circle
                                      cx={`${kp.x}%`}
                                      cy={`${kp.y}%`}
                                      r="1.4"
                                      fill="#f43f5e"
                                      opacity="0.95"
                                    />
                                    <circle
                                      cx={`${kp.x}%`}
                                      cy={`${kp.y}%`}
                                      r="2.5"
                                      fill="none"
                                      stroke="#f43f5e"
                                      strokeWidth="0.35"
                                      strokeDasharray="0.8,0.8"
                                    />
                                  </>
                                ) : (
                                  <circle
                                    cx={`${kp.x}%`}
                                    cy={`${kp.y}%`}
                                    r={isSelected ? '0.65' : '0.45'}
                                    fill="#10b981"
                                    stroke="#ffffff"
                                    strokeWidth="0.18"
                                  />
                                )}
                              </g>
                            ))}

                            {/* Callout cảnh báo gù lưng trên con bò què */}
                            {skel.keypoints[5].isAlert && isSelected && (
                              <g>
                                <rect
                                  x={`${skel.keypoints[5].x - 6}%`}
                                  y={`${skel.keypoints[5].y - 5.5}%`}
                                  width="14%"
                                  height="3.8%"
                                  rx="0.6"
                                  fill="rgba(244,63,94,0.92)"
                                />
                                <text
                                  x={`${skel.keypoints[5].x + 1}%`}
                                  y={`${skel.keypoints[5].y - 2.8}%`}
                                  textAnchor="middle"
                                  fill="#ffffff"
                                  fontSize="2.1"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  GÙ LƯNG 152°
                                </text>
                              </g>
                            )}

                            {/* Callout cảnh báo móng chân đau */}
                            {skel.keypoints[17].isAlert && isSelected && (
                              <g>
                                <rect
                                  x={`${skel.keypoints[17].x - 8}%`}
                                  y={`${skel.keypoints[17].y - 5.5}%`}
                                  width="18%"
                                  height="3.8%"
                                  rx="0.6"
                                  fill="rgba(239,68,68,0.95)"
                                />
                                <text
                                  x={`${skel.keypoints[17].x + 1}%`}
                                  y={`${skel.keypoints[17].y - 2.8}%`}
                                  textAnchor="middle"
                                  fill="#ffffff"
                                  fontSize="2.0"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  TỔN THƯƠNG MÓNG
                                </text>
                              </g>
                            )}
                          </g>
                        )}

                        {/* 2. LỚP BOUNDING BOX NHẬN DIỆN */}
                        {aiConfig.layerBox && (
                          <>
                            {/* Khung viền BBox */}
                            <rect
                              x={`${x}%`}
                              y={`${y}%`}
                              width={`${w}%`}
                              height={`${h}%`}
                              fill={boxBg}
                              stroke={boxColor}
                              strokeWidth={isSelected ? '0.75' : '0.45'}
                              rx="0.8"
                            />

                            {/* 4 Góc CAD Brackets nếu con bò đang được chọn */}
                            {isSelected && (
                              <g stroke={boxColor} strokeWidth="0.9" fill="none">
                                <path d={`M ${x + 1.5} ${y} L ${x} ${y} L ${x} ${y + 2.5}`} />
                                <path d={`M ${x + w - 1.5} ${y} L ${x + w} ${y} L ${x + w} ${y + 2.5}`} />
                                <path d={`M ${x} ${y + h - 2.5} L ${x} ${y + h} L ${x + 1.5} ${y + h}`} />
                                <path d={`M ${x + w} ${y + h - 2.5} L ${x + w} ${y + h} L ${x + w - 1.5} ${y + h}`} />
                              </g>
                            )}

                            {/* Header Tag trên đầu con bò (dùng native SVG để không vỡ font) */}
                            {aiConfig.layerHealth && (
                              <g>
                                <rect
                                  x={`${x}%`}
                                  y={`${Math.max(1, y - 4.5)}%`}
                                  width={`${Math.max(w * 0.95, 18)}%`}
                                  height="4.2%"
                                  rx="0.8"
                                  fill={boxColor}
                                  opacity="0.95"
                                />
                                <text
                                  x={`${x + 1}%`}
                                  y={`${Math.max(1, y - 4.5) + 3.0}%`}
                                  fill="#ffffff"
                                  fontSize="2.3"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  {`MÃ 0${codeNum} #${cow.id} · ${cow.severity === 'critical' ? 'BỆNH' : cow.severity === 'warning' ? 'NGHI' : 'ỔN'}`}
                                </text>

                                {/* Tag thông số sức khỏe phụ nếu con bò đang chọn */}
                                {isSelected && (
                                  <g>
                                    <rect
                                      x={`${x}%`}
                                      y={`${y + 0.8}%`}
                                      width={`${Math.max(w * 0.85, 17)}%`}
                                      height="3.8%"
                                      rx="0.6"
                                      fill="rgba(0,0,0,0.85)"
                                      stroke={boxColor}
                                      strokeWidth="0.25"
                                    />
                                    <text
                                      x={`${x + 1}%`}
                                      y={`${y + 3.4}%`}
                                      fill="#6ee7b7"
                                      fontSize="2.0"
                                      fontFamily="ui-monospace, monospace"
                                      fontWeight="bold"
                                    >
                                      {`Sprecher ${cow.locomotionScore} · ${cow.bodyTemp}°C`}
                                    </text>
                                  </g>
                                )}
                              </g>
                            )}
                          </>
                        )}
                      </g>
                    );
                  })}
                </svg>
              ) : (
                /* MÀN HÌNH AI ĐÃ TẮT */
                <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                  <div className="w-12 h-12 rounded-xl bg-neutral-800/80 border border-neutral-700 flex items-center justify-center mb-2.5">
                    <Power className="w-5 h-5 text-neutral-400" />
                  </div>
                  <span className="text-neutral-200 font-mono font-bold text-xs uppercase tracking-wider mb-1">
                    AI ĐÃ TẮT CHO {selectedCam.code}
                  </span>
                  <span className="text-neutral-400 text-[11px] max-w-xs font-sans mb-3">
                    Hệ thống đang chạy chế độ giám sát thường, chưa bật nhận diện khung xương & chẩn đoán.
                  </span>
                  <button
                    onClick={() => toggleCamAi(selectedCam.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>BẬT LẠI AI NGAY</span>
                  </button>
                </div>
              )}

              {/* Vùng click trực tiếp trên màn hình video để chọn con bò */}
              {isCamAiActive && cowsInCam.map((cow) => (
                <div
                  key={`click-ai-${cow.id}`}
                  onClick={() => handleSelectCow(cow)}
                  style={{
                    left: `${cow.boxCoords.x}%`,
                    top: `${cow.boxCoords.y}%`,
                    width: `${cow.boxCoords.w}%`,
                    height: `${cow.boxCoords.h}%`,
                  }}
                  className="absolute cursor-pointer z-10 hover:ring-1 hover:ring-emerald-400/60 rounded"
                  title={`Click để tiêu điểm Bò #${cow.id} (${cow.conditionTitle})`}
                />
              ))}

              {/* Top HUD Controls: Trạng thái & Quick Zoom */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-auto">
                <div className={`px-2 py-0.5 rounded backdrop-blur border text-[10px] font-mono flex items-center gap-1.5 shadow-sm ${
                  isLight ? "bg-white/95 border-emerald-400 text-emerald-800 font-semibold" : "bg-black/80 border-emerald-500/30 text-emerald-300"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isCamAiActive ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`} />
                  {isRealAiConnected ? (
                    <>
                      <span className="font-bold text-emerald-400">⚡ RTX 5060 Ti CUDA</span>
                      <span className={isLight ? "text-slate-400" : "text-neutral-500"}>|</span>
                      <span className="font-mono text-cyan-300">YOLO26 MASTER</span>
                    </>
                  ) : (
                    <span className="font-bold">{isCamAiActive ? 'AI DETECT 18 KHỚP' : 'AI STANDBY'}</span>
                  )}
                  <span className={isLight ? "text-slate-400" : "text-neutral-500"}>|</span>
                  <span className={isLight ? "text-slate-900 font-bold" : "text-white font-bold"}>
                    {aiConfig.mode === 'all_in_one' ? '4-IN-1' : aiConfig.mode.toUpperCase()}
                  </span>
                  <span className={isLight ? "text-slate-400" : "text-neutral-500"}>|</span>
                  <span>CONF {(aiConfig.conf * 100).toFixed(0)}%</span>
                </div>

                <div className={`flex items-center gap-1 backdrop-blur p-0.5 rounded border ${
                  isLight ? "bg-white/95 border-slate-300 shadow-xs" : "bg-black/80 border-white/10"
                }`}>
                  <button
                    onClick={() => setAiZoomLevel(1.0)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                      aiZoomLevel === 1.0
                        ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border border-[#71717a] shadow-sm')
                        : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'text-neutral-400 hover:text-white')
                    }`}
                    title="Toàn cảnh camera 1.0x (Xem tất cả bò)"
                  >
                    1.0x TOÀN CẢNH
                  </button>
                  <button
                    onClick={() => setAiZoomLevel(activeCow?.zoomScale || 3.8)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                      aiZoomLevel > 1.0
                        ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border border-[#71717a] shadow-sm')
                        : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'text-neutral-400 hover:text-white')
                    }`}
                    title="Phóng to bám theo Bounding Box cá thể bò đang chọn"
                  >
                    ZOOM BÒ
                  </button>
                  <button
                    onClick={() => {
                      if (!aiVideoRef.current) return;
                      if (isAiVideoPlaying) {
                        aiVideoRef.current.pause();
                        mainCamVideoRef.current?.pause();
                        setIsAiVideoPlaying(false);
                      } else {
                        aiVideoRef.current.play().catch(() => {});
                        mainCamVideoRef.current?.play().catch(() => {});
                        setIsAiVideoPlaying(true);
                      }
                    }}
                    className={`p-1 rounded cursor-pointer ${
                      isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100" : "text-neutral-300 hover:text-white hover:bg-white/10"
                    }`}
                    title={isAiVideoPlaying ? "Tạm dừng video" : "Tiếp tục phát"}
                  >
                    {isAiVideoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  </button>
                </div>
              </div>

            </div>

            {/* Dải thông tin Chẩn đoán lâm sàng & Khuyến nghị thú y của con bò đang chọn */}
            {activeCow && (
              <>
                <div className={`px-2.5 py-1.5 border-t text-xs font-mono shrink-0 space-y-1 ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#24252a] bg-[#101217] text-neutral-200"
                }`}>
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-emerald-600 font-bold shrink-0">LÂM SÀNG:</span>
                      <span className={`font-medium truncate ${isLight ? "text-slate-800" : "text-neutral-100"}`}>
                        {activeCow.conditionDetail}
                      </span>
                    </div>
                    <span className={`text-[10px] font-semibold shrink-0 px-1.5 py-0.2 rounded border ${
                      isLight ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                    }`}>
                      {activeCow.affectedPartLabel}
                    </span>
                  </div>
                  <div className={`flex items-center justify-between text-[10px] pt-0.5 border-t ${isLight ? "border-slate-200" : "border-white/[0.08]"}`}>
                    <span className={`truncate font-medium ${isLight ? "text-amber-700" : "text-amber-300"}`}>
                      ⚡ {activeCow.suggestedAction}
                    </span>
                    <span className={`font-mono text-[9px] shrink-0 font-bold ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
                      {aiConfig.imgsz}P · {(aiConfig.conf * 100).toFixed(0)}% CONF · {aiConfig.turboMode ? '60FPS' : '30FPS'}
                    </span>
                  </div>
                </div>

                {/* Dải điều khiển chân Cột 3: 4 Chỉ số & 2 Nút bấm */}
                <div className={`p-2 border-t flex items-center justify-between gap-2 shrink-0 ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#24252a] bg-[#141519] text-white"
                }`}>
                  {/* 4 Chỉ số cốt lõi thu gọn */}
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">ĐI:</span>
                      <span className={`font-bold ${activeCow.locomotionScore > 2.5 ? 'text-rose-500' : (isLight ? 'text-slate-900' : 'text-white')}`}>
                        {activeCow.locomotionScore}/5
                      </span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">T:</span>
                      <span className={`font-bold ${activeCow.bodyTemp > 39.5 ? 'text-rose-500' : activeCow.bodyTemp > 39.0 ? 'text-amber-500' : (isLight ? 'text-slate-900' : 'text-white')}`}>
                        {activeCow.bodyTemp}°C
                      </span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">NHAI:</span>
                      <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{activeCow.ruminationMin}p</span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">SỮA:</span>
                      <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{activeCow.dailyMilkKg}L</span>
                    </div>
                  </div>

                  {/* 2 Nút thực thi tức thời */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => showActionToast(`Đã gửi yêu cầu thú y khám Bò #${activeCow.id}!`)}
                      className={`py-1 px-2.5 rounded ${isLight ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm" : "bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a] font-bold"} text-[10.5px] font-mono transition-all shadow cursor-pointer whitespace-nowrap`}
                    >
                      KHÁM THÚ Y
                    </button>
                    <button
                      onClick={() => showActionToast(`Đã chuyển Bò #${activeCow.id} vào ô T-02!`)}
                      className={`py-1 px-2.5 rounded font-mono font-bold text-[10.5px] border shadow-sm transition-all cursor-pointer whitespace-nowrap ${
                        isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm" : "bg-[#222328] hover:bg-[#32333a] text-neutral-200 hover:text-white border-[#32333a]"
                      }`}
                    >
                      Ô T-02
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* BẢNG ĐIỀU KHIỂN THÔNG SỐ AI THỜI GIAN THỰC (ĐÃ CHUYỂN XUỐNG DƯỚI CÙNG CỘT 3 - KHÔNG CÒN CHE VIDEO) */}
            {showLiveToolPanel && (
              <div className={`p-2.5 border-t text-xs font-mono space-y-2 shrink-0 animate-in fade-in slide-in-from-bottom-2 ${
                isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#101116] border-[#24252a] text-neutral-200"
              }`}>
                {/* Tiêu đề thanh công cụ & nút đóng */}
                <div className="flex items-center justify-between pb-1 border-b border-white/[0.08]">
                  <div className="flex items-center gap-1.5 font-bold text-[11px] text-emerald-400">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>THÔNG SỐ THỊ GIÁC AI (LIVE VISION CONTROLS)</span>
                  </div>
                  <button
                    onClick={() => setShowLiveToolPanel(false)}
                    className="text-neutral-400 hover:text-white text-xs px-1.5 py-0.2 rounded hover:bg-white/10 cursor-pointer"
                  >
                    ✕ Đóng
                  </button>
                </div>

                {/* 1. Chế độ AI Mode */}
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[10px] text-neutral-400 font-bold uppercase">Chế độ AI:</span>
                  <div className="flex items-center gap-1">
                    {[
                      { id: 'all_in_one', label: '4-in-1 Tổng Hợp' },
                      { id: 'detect', label: 'Khung Box' },
                      { id: 'pose', label: 'Khung Xương 18 Khớp' },
                      { id: 'health', label: 'Khám Thú Y' }
                    ].map(m => (
                      <button
                        key={m.id}
                        onClick={() => updateAiConfigParam({ mode: m.id as any })}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold transition-all cursor-pointer ${
                          aiConfig.mode === m.id
                            ? (isLight ? 'bg-emerald-600 text-white' : 'bg-emerald-500 text-black font-extrabold shadow-sm')
                            : (isLight ? 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300' : 'bg-[#1e1f26] hover:bg-[#282932] text-neutral-300 border border-white/10')
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Bật / Tắt Lớp (Layer Toggles) */}
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[10px] text-neutral-400 font-bold uppercase">Lớp Hiển Thị:</span>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      onClick={() => updateAiConfigParam({ layerBox: !aiConfig.layerBox })}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                        aiConfig.layerBox
                          ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                          : 'bg-white/5 text-neutral-400 border-white/10'
                      }`}
                    >
                      🟩 Khung Box: {aiConfig.layerBox ? 'BẬT' : 'TẮT'}
                    </button>
                    <button
                      onClick={() => updateAiConfigParam({ layerSkeleton: !aiConfig.layerSkeleton })}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                        aiConfig.layerSkeleton
                          ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                          : 'bg-white/5 text-neutral-400 border-white/10'
                      }`}
                    >
                      🦴 Khung Xương: {aiConfig.layerSkeleton ? 'BẬT' : 'TẮT'}
                    </button>
                    <button
                      onClick={() => updateAiConfigParam({ layerHealth: !aiConfig.layerHealth })}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                        aiConfig.layerHealth
                          ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                          : 'bg-white/5 text-neutral-400 border-white/10'
                      }`}
                    >
                      🩺 Sức Khỏe: {aiConfig.layerHealth ? 'BẬT' : 'TẮT'}
                    </button>
                    <button
                      onClick={() => updateAiConfigParam({ layerMask: !aiConfig.layerMask })}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                        aiConfig.layerMask
                          ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                          : 'bg-white/5 text-neutral-400 border-white/10'
                      }`}
                    >
                      🌾 Máng Cỏ: {aiConfig.layerMask ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>
                </div>

                {/* 3. Sliders Conf & IoU */}
                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-white/[0.06]">
                  <div>
                    <div className="flex justify-between items-center text-[10px] mb-1">
                      <span className="text-neutral-400 font-bold uppercase">Độ Nhạy (CONF):</span>
                      <span className="text-amber-400 font-bold font-mono">{(aiConfig.conf * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.10"
                      max="0.80"
                      step="0.01"
                      value={aiConfig.conf}
                      onChange={(e) => updateAiConfigParam({ conf: parseFloat(e.target.value) })}
                      className="w-full accent-emerald-500 h-1.5 bg-[#252630] rounded cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-[10px] mb-1">
                      <span className="text-neutral-400 font-bold uppercase">Lọc Trùng (IOU):</span>
                      <span className="text-sky-400 font-bold font-mono">{(aiConfig.iou * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.20"
                      max="0.80"
                      step="0.05"
                      value={aiConfig.iou}
                      onChange={(e) => updateAiConfigParam({ iou: parseFloat(e.target.value) })}
                      className="w-full accent-sky-500 h-1.5 bg-[#252630] rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* 4. 1-Click Presets & FPS */}
                <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/[0.06] flex-wrap">
                  <div className="flex items-center gap-1 text-[9.5px]">
                    <span className="text-neutral-400">Preset:</span>
                    <button
                      onClick={() => updateAiConfigParam({ conf: 0.25, iou: 0.55 }, 'Preset Cân Bằng (Conf 0.25)')}
                      className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                        aiConfig.conf === 0.25 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                      }`}
                    >
                      ⭐ Cân Bằng (0.25)
                    </button>
                    <button
                      onClick={() => updateAiConfigParam({ conf: 0.15, iou: 0.50 }, 'Preset Bắt Hết Bò (Conf 0.15)')}
                      className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                        aiConfig.conf === 0.15 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                      }`}
                    >
                      🎯 Bắt Hết Bò (0.15)
                    </button>
                    <button
                      onClick={() => updateAiConfigParam({ conf: 0.35, iou: 0.60 }, 'Preset Chống Nhiễu (Conf 0.35)')}
                      className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                        aiConfig.conf === 0.35 ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                      }`}
                    >
                      🛡️ Chống Nhiễu (0.35)
                    </button>
                  </div>

                  <button
                    onClick={() => updateAiConfigParam({ turboMode: !aiConfig.turboMode }, `Chế độ xử lý: ${!aiConfig.turboMode ? '60 FPS Turbo' : '30 FPS Chuẩn'}`)}
                    className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-bold border transition-all cursor-pointer ${
                      aiConfig.turboMode ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs' : 'bg-white/5 text-neutral-400 border-white/10'
                    }`}
                  >
                    ⚡ {aiConfig.turboMode ? 'TURBO 60 FPS' : '30 FPS'}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* 3D Walkthrough & Real Barn Video Modal */}
      <Barn3dWalkthroughModal
        isOpen={show3dModal}
        onClose={() => setShow3dModal(false)}
      />

      {/* AI Vision & Pipeline Settings Modal */}
      <AiVisionSettingsModal
        theme={theme}
        isOpen={showAiSettingsModal}
        onClose={() => setShowAiSettingsModal(false)}
        config={aiConfig}
        onUpdateConfig={(newCfg) => setAiConfig(newCfg)}
      />

      {/* Floating Action Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-[#141418]/95 backdrop-blur-xl border border-white/20 text-white text-xs font-mono shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}

    </div>
  );
}
