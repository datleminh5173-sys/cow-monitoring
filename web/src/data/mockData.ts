import { Barn, BulkMilkTank, CalfInfo, ClusterInfo, CowAlert, Device, TMRTruck } from '../types';

export const clusters: ClusterInfo[] = [
  { id: 'C1', name: 'Cụm Trang Trại #1', region: 'Khu Bò Vắt Sữa Cao Sản', totalBarns: 300, activeCows: 18450, onlineDevices: 124, totalDevices: 128, criticalAlerts: 3 },
  { id: 'C2', name: 'Cụm Trang Trại #2', region: 'Khu Bò Cạn Sữa & Sinh Sản', totalBarns: 300, activeCows: 17920, onlineDevices: 118, totalDevices: 120, criticalAlerts: 1 },
  { id: 'C3', name: 'Cụm Trang Trại #3', region: 'Khu Đàn Bò Hậu Bị', totalBarns: 300, activeCows: 17680, onlineDevices: 95, totalDevices: 96, criticalAlerts: 0 },
  { id: 'C4', name: 'Cụm Trang Trại #4', region: 'Khu Bệnh Xá & Điều Trị', totalBarns: 300, activeCows: 16950, onlineDevices: 112, totalDevices: 112, criticalAlerts: 2 },
];

export const initialDevices: Device[] = [
  {
    id: 'DEV-CAM-01',
    name: 'Cam 01 · Chuồng B142 (Lối đi chính)',
    type: 'camera_colorvu',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B142',
    locationName: 'Lối đi cân đo & Cổng vào chuồng',
    ipAddress: '192.168.10.41',
    port: 554,
    protocol: 'RTSP',
    rtspUrl: 'rtsp://admin:SumoTech@192.168.10.41:554/Streaming/Channels/101',
    status: 'online',
    aiCapabilities: ['detection_obb', 'pose_18kp', 'eartag_ocr', 'lameness_gait'],
    streamUrl: '/media/demo_pose.mp4',
    fps: 30,
    latencyMs: 142,
    resolution: '2688x1520 (4MP)',
    lastPing: 'Vừa xong (3ms)',
    uptime: '18 ngày 06 giờ',
    hardwareModel: 'Hikvision DS-2CD2047G2-LU (ColorVu)',
    firmwareVersion: 'V5.7.11_240815',
    macAddress: 'BC:54:36:A1:09:41'
  },
  {
    id: 'DEV-CAM-02',
    name: 'Cam 02 · Máng Cỏ Chuồng B142 (RGB-D)',
    type: 'camera_rgbd',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B142',
    locationName: 'Máng ăn trung tâm (Đo thể tích)',
    ipAddress: '192.168.10.42',
    port: 8554,
    protocol: 'WebRTC',
    rtspUrl: 'rtsp://edge-gateway:8554/live/bunk_depth_c1_b142',
    status: 'online',
    aiCapabilities: ['bunk_rgbd'],
    streamUrl: '/media/demo_depth.mp4',
    fps: 28,
    latencyMs: 98,
    resolution: '1920x1080 + Depth PointCloud',
    lastPing: 'Vừa xong (2ms)',
    uptime: '18 ngày 06 giờ',
    hardwareModel: 'Orbbec Gemini 335L Industrial Depth',
    firmwareVersion: 'v1.4.2-firmware',
    macAddress: 'BC:54:36:A1:09:42'
  },
  {
    id: 'DEV-CAM-03',
    name: 'Cam 03 · Hành Lang Cổng Vắt Sữa Rotary',
    type: 'camera_varifocal',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B089',
    locationName: 'Lối ra vào dàn vắt sữa Rotary 80 chỗ',
    ipAddress: '192.168.10.55',
    port: 554,
    protocol: 'RTSP',
    rtspUrl: 'rtsp://admin:SumoTech@192.168.10.55:554/Streaming/Channels/101',
    status: 'online',
    aiCapabilities: ['detection_obb', 'eartag_ocr'],
    streamUrl: '/media/demo_eartag.mp4',
    fps: 30,
    latencyMs: 165,
    resolution: '3840x2160 (4K 8MP)',
    lastPing: 'Vừa xong (4ms)',
    uptime: '42 ngày 12 giờ',
    hardwareModel: 'Hikvision DS-2CD2686G2-IZS Motorized Varifocal',
    firmwareVersion: 'V5.7.13_240901',
    macAddress: 'BC:54:36:B2:11:55'
  },
  {
    id: 'DEV-CAM-04',
    name: 'Cam 04 · Khối Giám Sát Hành Vi Chuồng Nghỉ',
    type: 'camera_colorvu',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B012',
    locationName: 'Góc chuồng nghỉ & Đệm cát nằm',
    ipAddress: '192.168.10.63',
    port: 554,
    protocol: 'RTSP',
    rtspUrl: 'rtsp://admin:SumoTech@192.168.10.63:554/Streaming/Channels/101',
    status: 'online',
    aiCapabilities: ['detection_obb', 'pose_18kp'],
    streamUrl: '/media/demo_behavior.mp4',
    fps: 30,
    latencyMs: 130,
    resolution: '2688x1520 (4MP)',
    lastPing: 'Vừa xong (3ms)',
    uptime: '15 ngày 21 giờ',
    hardwareModel: 'Hikvision DS-2CD2047G2-LU',
    firmwareVersion: 'V5.7.11_240815',
    macAddress: 'BC:54:36:C3:44:63'
  },
  {
    id: 'DEV-CAM-05',
    name: 'Cam 05 · Theo Dõi Đàn 4-in-1 Fusion',
    type: 'camera_colorvu',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B035',
    locationName: 'Khu vực chuyển tiếp chuồng cách ly',
    ipAddress: '192.168.10.70',
    port: 554,
    protocol: 'RTSP',
    rtspUrl: 'rtsp://admin:SumoTech@192.168.10.70:554/Streaming/Channels/101',
    status: 'online',
    aiCapabilities: ['detection_obb', 'pose_18kp', 'eartag_ocr', 'lameness_gait'],
    streamUrl: '/media/demo_4in1.mp4',
    fps: 29,
    latencyMs: 140,
    resolution: '2560x1440 (2K)',
    lastPing: 'Vừa xong (3ms)',
    uptime: '9 ngày 04 giờ',
    hardwareModel: 'Hikvision DS-2CD2047G2-LU',
    firmwareVersion: 'V5.7.11_240815',
    macAddress: 'BC:54:36:D4:55:70'
  },
  {
    id: 'DEV-CAM-06',
    name: 'Cam 06 · Phân Đoạn Cơ Thể Bò',
    type: 'camera_colorvu',
    clusterId: 'C1',
    clusterName: 'Cụm Trang Trại #1',
    barnId: 'B058',
    locationName: 'Trạm cọ lưng xoay & Máng nước',
    ipAddress: '192.168.10.82',
    port: 554,
    protocol: 'RTSP',
    rtspUrl: 'rtsp://admin:SumoTech@192.168.10.82:554/Streaming/Channels/101',
    status: 'online',
    aiCapabilities: ['detection_obb'],
    streamUrl: '/media/demo_seg.mp4',
    fps: 30,
    latencyMs: 125,
    resolution: '2688x1520',
    lastPing: 'Vừa xong (2ms)',
    uptime: '11 ngày 14 giờ',
    hardwareModel: 'Hikvision ColorVu DarkFighter',
    firmwareVersion: 'V5.7.11_240815',
    macAddress: 'BC:54:36:E5:66:82'
  }
];

export const initialAlerts: CowAlert[] = [
  {
    id: 'ALT-20261022-001',
    timestamp: '08:42:15',
    clusterId: 'C1',
    barnId: 'B142',
    cowId: 'VN-8842',
    severity: 'critical',
    category: 'lameness',
    title: 'Khập khiễng cấp 3.8 — Chân sau phải',
    description: 'Pose AI phát hiện lưng gù 15.2° khi bước qua cổng vắt sữa. Đối chiếu máy đo Afimilk: Sản lượng sữa giảm 44% (-14.3 Lít).',
    metrics: {
      lamenessScore: 3.8,
      spineArchDegree: 15.2,
      milkYieldToday: 18.2,
      milkYieldNormal: 32.5,
      milkDropPct: -44.0,
      ruminationMinutes: 140,
      ruminationDropPct: -70.8
    },
    pedigree: {
      breed: 'Holstein Friesian (HF) Thuần Chủng Úc',
      sireName: 'Semex SUPERPOWER-ET (HOUSAM007149464)',
      lactation: 2,
      daysInMilk: 114,
      peakYieldLiters: 42.5,
      accumulated305DaysLiters: 10450,
      antibioticWithholdingDaysRemaining: 3
    },
    hoofInspection: {
      condition: 'Viêm Kẽ Móng Kép (Digital Dermatitis M2) & Áp Xe Gót Móng',
      beforeNotes: 'Tổn thương loét sâu 3cm tại kẽ móng chân sau phải, móng bở tẽ đôi, bò không dám tì lực.',
      afterNotes: 'Đã gọt tỉa phẳng móng, khử trùng bôi cồn sát khuẩn Oxytetracycline và dán guốc gỗ nâng cao 2.5cm.',
      beforePhotoUrl: '/media/hardware/colorvu_bullet.jpg',
      afterPhotoUrl: '/media/hardware/colorvu_bullet.jpg',
      technicianName: 'KTV Chăm Sóc Móng: Đặng Văn Long',
      dateProcessed: '22/10/2026'
    },
    draftingGateStatus: 'pending',
    status: 'pending',
    assignedVet: 'BS. Lê Minh Tuấn (Ca 1)',
    snapshotUrl: '/media/demo_pose.mp4',
    videoSnippetUrl: '/media/demo_pose.mp4'
  },
  {
    id: 'ALT-20261022-002',
    timestamp: '08:15:30',
    clusterId: 'C1',
    barnId: 'B089',
    cowId: 'VN-7612',
    severity: 'critical',
    category: 'lameness',
    title: 'Đau móng cấp 3.2 — Chân trước trái',
    description: 'Bò đi tập tễnh, bước chân ngắn. Sản lượng sữa tụt từ 30.5L xuống 21.0L (-31%). Cần gọt móng và tiêu viêm.',
    metrics: {
      lamenessScore: 3.2,
      spineArchDegree: 12.4,
      milkYieldToday: 21.0,
      milkYieldNormal: 30.5,
      milkDropPct: -31.1,
      ruminationMinutes: 220,
      ruminationDropPct: -54.2
    },
    pedigree: {
      breed: 'Holstein Friesian (HF) Thuần Chủng Mỹ',
      sireName: 'ABS ACHIEVER-ET (HO840M3128557482)',
      lactation: 3,
      daysInMilk: 185,
      peakYieldLiters: 39.8,
      accumulated305DaysLiters: 9800,
      antibioticWithholdingDaysRemaining: 0
    },
    draftingGateStatus: 'routed_to_treatment',
    status: 'acknowledged',
    assignedVet: 'BS. Hoàng Văn Nam',
    treatmentNotes: 'Đã gạt cổng cách ly tự động sang Chuồng Thú Y T-02 lúc 08:30',
    snapshotUrl: '/media/demo_pose.mp4',
    videoSnippetUrl: '/media/demo_pose.mp4'
  },
  {
    id: 'ALT-20261022-003',
    timestamp: '07:30:12',
    clusterId: 'C1',
    barnId: 'B012',
    cowId: 'VN-2311',
    severity: 'critical',
    category: 'inactivity',
    title: 'Nằm liệt bất thường liên tục > 4.5 giờ',
    description: 'Bò nằm lì trên đệm cát không đứng dậy ăn cỏ. Nhai lại chỉ đạt 80 phút. Nghi ngờ sốt sữa sau sinh (Milk Fever).',
    metrics: {
      inactivityHours: 4.8,
      milkYieldToday: 12.0,
      milkYieldNormal: 28.0,
      milkDropPct: -57.1,
      ruminationMinutes: 80,
      ruminationDropPct: -83.3
    },
    draftingGateStatus: 'routed_to_treatment',
    status: 'dispatched',
    assignedVet: 'BS. Lê Minh Tuấn (Ca 1)',
    treatmentNotes: 'Đang truyền Calci Borogluconate tĩnh mạch tại chuồng',
    snapshotUrl: '/media/demo_behavior.mp4',
    videoSnippetUrl: '/media/demo_behavior.mp4'
  },
  {
    id: 'ALT-20261022-004',
    timestamp: '06:50:00',
    clusterId: 'C1',
    barnId: 'B035',
    cowId: 'VN-2419',
    severity: 'warning',
    category: 'estrus',
    title: 'Phát hiện động dục (Estrus) — Thời điểm vàng phối giống',
    description: 'Chỉ số vận động tăng +145%, nhảy bạn tình được camera ghi nhận 4 lần. Đề xuất phối tinh nhân tạo trong 10-14h tới.',
    metrics: {
      milkYieldToday: 31.0,
      milkYieldNormal: 31.5,
      milkDropPct: -1.6,
      ruminationMinutes: 390,
      ruminationDropPct: -18.7
    },
    draftingGateStatus: 'pending',
    status: 'acknowledged',
    assignedVet: 'KTV Thụ Tinh: Trần Quốc Dũng'
  },
  {
    id: 'ALT-20261022-005',
    timestamp: '06:10:45',
    clusterId: 'C1',
    barnId: 'B058',
    cowId: 'VN-1092',
    severity: 'info',
    category: 'lameness',
    title: 'Đã hoàn tất gọt móng phục hồi (Cấp 2.0)',
    description: 'BS. Tuấn đã xử lý gọt móng kẽ ngón và bôi cồn sát trùng. Bò đã được trả về lại ô chuồng B058 theo dõi.',
    metrics: {
      lamenessScore: 2.0,
      milkYieldToday: 26.5,
      milkYieldNormal: 28.0,
      milkDropPct: -5.3
    },
    draftingGateStatus: 'in_herd',
    status: 'treated',
    assignedVet: 'BS. Lê Minh Tuấn'
  }
];

export const initialTMRTrucks: TMRTruck[] = [
  {
    id: 'TRUCK-01',
    name: 'Xe Bồn TMR Số 01 (12 Tấn)',
    driverName: 'Nguyễn Văn Hùng',
    capacityTons: 12,
    currentLoadKg: 8500,
    assignedBarn: 'Chuồng B142',
    formulaCode: 'TMR-02 (Cao Sản 35L)',
    status: 'dispensing',
    lastDispatched: '09:15'
  },
  {
    id: 'TRUCK-02',
    name: 'Xe Bồn TMR Số 02 (12 Tấn)',
    driverName: 'Lê Quang Đạt',
    capacityTons: 12,
    currentLoadKg: 11200,
    assignedBarn: 'Chuồng B089',
    formulaCode: 'TMR-01 (Bò Đầu Kỳ)',
    status: 'mixing',
    lastDispatched: '09:40'
  },
  {
    id: 'TRUCK-03',
    name: 'Xe Bồn TMR Số 03 (14 Tấn)',
    driverName: 'Trần Đình Toàn',
    capacityTons: 14,
    currentLoadKg: 0,
    assignedBarn: 'Trạm Nạp Liệu Trung Tâm',
    formulaCode: 'TMR-04 (Bò Cạn Sữa)',
    status: 'idle',
    lastDispatched: '07:20'
  }
];

export const initialBulkMilkTank: BulkMilkTank = {
  id: 'TANK-15K-01',
  name: 'Bồn Gom Sữa Lạnh Trung Tâm #01 (Dàn Vắt Rotary C1)',
  capacityLiters: 15000,
  volumeLiters: 14250,
  temperatureC: 3.4,
  targetTempRange: '2.0°C – 4.0°C',
  agitatorStatus: 'running',
  chillerStatus: 'normal',
  antibioticLockoutArmed: true,
  dumpBucketLiters: 48.5,
  lastCleanedCIP: '05:30 (Quy trình CIP 5 bước Tự Động)',
  fatPercent: 3.82,
  proteinPercent: 3.24,
  somaticCellCount: 145000
};

export const initialCalves: CalfInfo[] = [
  {
    id: 'CALF-01',
    eartag: 'VN-CALF-089',
    motherId: 'VN-8842',
    ageDays: 14,
    weightKg: 46.5,
    dailyGainKg: 0.85,
    colostrumBrix: 24.5,
    dailyMilkIntakeLiters: 5.8,
    bodyTempC: 38.6,
    healthStatus: 'healthy',
    housingHutch: 'Ô Nuôi Cá Thể H-14',
    thermalImageUrl: '/media/hardware/thermal_concept_diagram.png',
    lastFedTime: '08:30'
  },
  {
    id: 'CALF-02',
    eartag: 'VN-CALF-090',
    motherId: 'VN-7612',
    ageDays: 8,
    weightKg: 41.2,
    dailyGainKg: 0.78,
    colostrumBrix: 23.8,
    dailyMilkIntakeLiters: 5.2,
    bodyTempC: 38.8,
    healthStatus: 'healthy',
    housingHutch: 'Ô Nuôi Cá Thể H-15',
    thermalImageUrl: '/media/hardware/thermal_concept_diagram.png',
    lastFedTime: '08:45'
  },
  {
    id: 'CALF-03',
    eartag: 'VN-CALF-091',
    motherId: 'VN-2311',
    ageDays: 3,
    weightKg: 38.0,
    dailyGainKg: 0.65,
    colostrumBrix: 26.2,
    dailyMilkIntakeLiters: 4.8,
    bodyTempC: 39.9,
    healthStatus: 'fever_pneumonia',
    housingHutch: 'Ô Nuôi Cá Thể H-16 (Sưởi Hồng Ngoại)',
    thermalImageUrl: '/media/hardware/thermal_concept_diagram.png',
    lastFedTime: '07:15'
  },
  {
    id: 'CALF-04',
    eartag: 'VN-CALF-092',
    motherId: 'VN-1092',
    ageDays: 21,
    weightKg: 52.4,
    dailyGainKg: 0.92,
    colostrumBrix: 22.5,
    dailyMilkIntakeLiters: 6.0,
    bodyTempC: 38.5,
    healthStatus: 'healthy',
    housingHutch: 'Ô Nuôi Cá Thể H-17',
    thermalImageUrl: '/media/hardware/thermal_concept_diagram.png',
    lastFedTime: '09:00'
  }
];

export function generateClusterBarns(clusterId: string, clusterName: string): Barn[] {
  const barns: Barn[] = [];
  const groups: Array<Barn['groupName']> = [
    'Bò vắt sữa (Cao sản)',
    'Bò vắt sữa (Cao sản)',
    'Bò cạn sữa',
    'Bò hậu bị',
    'Khu cách ly thú y'
  ];

  for (let i = 1; i <= 60; i++) {
    const numStr = i.toString().padStart(3, '0');
    const barnCode = `B${numStr}`;
    const group = groups[i % groups.length];

    let status: Barn['status'] = 'ok';
    let flaggedCowId: string | undefined = undefined;
    let flaggedIssue: string | undefined = undefined;
    let flaggedScore: number | undefined = undefined;
    let alertsCount = 0;
    let bunkScore = +(2.8 + Math.sin(i * 0.4) * 0.8).toFixed(1);
    let targetKg = 450;
    let residualKg = Math.round(bunkScore * 95 + 40);

    if (clusterId === 'C1' && i === 142) {
      status = 'critical';
      flaggedCowId = 'VN-8842';
      flaggedIssue = 'Què chân sau cấp 3.8 (Sữa tụt -44%)';
      flaggedScore = 3.8;
      alertsCount = 2;
    } else if (clusterId === 'C1' && i === 89) {
      status = 'critical';
      flaggedCowId = 'VN-7612';
      flaggedIssue = 'Máng cỏ cạn kiệt (Còn 12 kg)';
      bunkScore = 0.4;
      residualKg = 12;
      alertsCount = 1;
    } else if (clusterId === 'C1' && i === 12) {
      status = 'critical';
      flaggedCowId = 'VN-2311';
      flaggedIssue = 'Bò nằm liệt đệm cát > 4.5h';
      flaggedScore = 4.2;
      alertsCount = 1;
    } else if (clusterId === 'C1' && i === 24) {
      status = 'warning';
      flaggedIssue = 'Stress nhiệt chuồng (THI 79.2 - 32.1°C)';
      alertsCount = 1;
    } else if (clusterId === 'C1' && i === 58) {
      status = 'ok';
      flaggedCowId = 'VN-1092';
      flaggedIssue = 'Đã gọt móng xong (Phục hồi)';
      flaggedScore = 2.0;
      alertsCount = 0;
    }

    const temp = +(26.5 + Math.sin(i) * 3).toFixed(1);
    const humidity = +(72 + Math.cos(i) * 8).toFixed(0);
    const thi = +(temp + 0.55 * (1 - humidity / 100) * (temp - 14.4) + 46.4).toFixed(1);

    barns.push({
      id: `${clusterId}-${barnCode}`,
      code: barnCode,
      clusterId,
      clusterName,
      groupName: group,
      status,
      cowCount: 60,
      alertsCount,
      bunkScore,
      residualKg,
      targetKg,
      ambientTemp: temp,
      humidity: Number(humidity),
      thiIndex: thi,
      flaggedCowId,
      flaggedIssue,
      flaggedScore,
      primaryCameraId: i === 142 ? 'DEV-CAM-01' : (i === 89 ? 'DEV-CAM-03' : 'DEV-CAM-04')
    });
  }

  return barns;
}
