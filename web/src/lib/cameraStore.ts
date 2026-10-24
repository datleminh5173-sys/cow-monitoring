export type BarnType = 'housing' | 'milking';

export interface CameraDef {
  id: string;
  code: string;
  name: string;
  barnType: BarnType;
  barnNumber: string;
  zone: string;
  streamUrl: string;
  rtspUrl?: string;
  functionDesc: string;
  cowCount: {
    total: number;
    subDetail: string;
    density: string;
  };
  healthMetrics: {
    statusRate: string;
    locomotionScore: string;
    isLocomotionAlert?: boolean;
    tempAvg: string;
    rumination: string;
  };
  specificFeature: {
    label1: string;
    val1: string;
    label2: string;
    val2: string;
    label3: string;
    val3: string;
  };
  pos2d: {
    x: number;
    y: number;
    dirAngle: number; // in degrees
    fovArc: number;   // beam span in degrees
  };
}

export const DEFAULT_CAMERAS: CameraDef[] = [
  // 6 CAMERAS CHO CHUỒNG NUÔI
  {
    id: 'h-cam-1',
    code: 'CAM 1',
    name: 'Máng Cỏ TMR & Tuyến AGV Vun Cỏ',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Trục Máng Cỏ TMR & Tuyến Di Chuyển Robot AGV',
    streamUrl: '/media/demo_depth.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.41:554/h264/ch1/main',
    functionDesc: 'Đo độ dày lớp cỏ TMR 3D & Điều phối Robot AGV tự động vun cỏ',
    cowCount: {
      total: 48,
      subDetail: '42 con đang ăn · 6 con đứng chờ',
      density: '0.82 m²/con (Thông thoáng)'
    },
    healthMetrics: {
      statusRate: '98.5% Bình thường',
      locomotionScore: 'Điểm 1.1 / 5 (Rất tốt)',
      tempAvg: '38.5°C (Bình thường)',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ dày lớp cỏ TMR',
      val1: '4.2 cm (Cần vun cỏ)',
      label2: 'Mức hụt cỏ',
      val2: '32% so với định mức',
      label3: 'Robot AGV OptiDuo',
      val3: 'Đã phát lệnh vun cỏ tự động'
    },
    pos2d: { x: 240, y: 260, dirAngle: 0, fovArc: 70 }
  },
  {
    id: 'h-cam-2',
    code: 'CAM 2',
    name: 'Rào Headlock & Thể Trạng BCS',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Dãy Rào Tự Khóa Headlock Ăn Cỏ',
    streamUrl: '/media/demo_4in1.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.42:554/h264/ch1/main',
    functionDesc: 'Nhận diện thẻ tai bò & Chấm điểm thể trạng BCS khi đứng ăn',
    cowCount: {
      total: 36,
      subDetail: '30 con đứng ăn · 6 con uống nước',
      density: '0.90 m²/con'
    },
    healthMetrics: {
      statusRate: '97.0% Bình thường',
      locomotionScore: 'Điểm 1.3 / 5 (Bình thường)',
      tempAvg: '38.6°C',
      rumination: '56 nhịp/phút'
    },
    specificFeature: {
      label1: 'Nhận diện thẻ tai RFID',
      val1: 'Đọc tức thời 100% bò tại rào',
      label2: 'Điểm thể trạng BCS',
      val2: '3.25 / 5.0 (Cân đối chuẩn)',
      label3: 'Tỷ lệ đứng ăn',
      val3: '42/50 vị trí headlock'
    },
    pos2d: { x: 420, y: 215, dirAngle: 60, fovArc: 65 }
  },
  {
    id: 'h-cam-3',
    code: 'CAM 3',
    name: 'Dãy Ô Nằm Cát & Nhai Lại (Bắc)',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Dãy Ô Nằm Đệm Cát Phía Bắc · Khu Nghỉ Ngơi',
    streamUrl: '/media/demo_behavior.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.43:554/h264/ch1/main',
    functionDesc: 'Đo nhịp nhai lại & Tỷ lệ bò nằm nghỉ đệm cát (Chỉ số SCI)',
    cowCount: {
      total: 42,
      subDetail: '38 con đang nằm · 4 con đứng',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '99.0% Tốt',
      locomotionScore: 'Điểm 1.0 / 5 (Không què)',
      tempAvg: '38.4°C',
      rumination: '60 nhịp/phút (Cao)'
    },
    specificFeature: {
      label1: 'Chỉ số thoải mái SCI',
      val1: '89.5% [Đạt chuẩn >85%]',
      label2: 'Tần số nhai lại TB',
      val2: '58 - 62 nhịp/phút',
      label3: 'Tình trạng đệm lót',
      val3: 'Cát khô ráo, tơi xốp sạch'
    },
    pos2d: { x: 520, y: 70, dirAngle: 90, fovArc: 85 }
  },
  {
    id: 'h-cam-4',
    code: 'CAM 4',
    name: 'Hành Lang Cào Phân & Dáng Đi Què',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Hành Lang Cào Phân Nam · Lối Di Chuyển',
    streamUrl: '/media/demo_tracking.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.44:554/h264/ch1/main',
    functionDesc: 'Phân tích dáng đi khung xương (Locomotion Scoring) & Giám sát cào phân',
    cowCount: {
      total: 40,
      subDetail: '36 con nằm · 4 con đang di chuyển',
      density: '1 con / ô'
    },
    healthMetrics: {
      statusRate: '96.2% Bình thường',
      locomotionScore: 'Điểm 1.2 / 5 (Rất tốt)',
      tempAvg: '38.6°C',
      rumination: '55 nhịp/phút'
    },
    specificFeature: {
      label1: 'Phát hiện què chân sớm',
      val1: '0 ca què nặng / 1 ca khẽ gù',
      label2: 'Điểm di chuyển TB',
      val2: 'Điểm 1.2 / 5 (Rất tốt)',
      label3: 'Cánh cào phân tự động',
      val3: 'Đang cào chu kỳ 2'
    },
    pos2d: { x: 680, y: 380, dirAngle: 180, fovArc: 70 }
  },
  {
    id: 'h-cam-5',
    code: 'CAM 5',
    name: 'Trạm Chổi Cọ Lưng & Cám Tinh',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Trạm Chổi Cọ Massage & Cấp Cám Tinh Thông Minh',
    streamUrl: '/media/demo_box.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.45:554/h264/ch1/main',
    functionDesc: 'Phát hiện hành vi Bò Động Dục (Mounting / Nhảy chồm) & Giám sát trạm cám tinh',
    cowCount: {
      total: 8,
      subDetail: '3 con đang cọ · 5 con xếp hàng',
      density: 'Khu vực chuyển làn'
    },
    healthMetrics: {
      statusRate: '95.0% Bình thường',
      locomotionScore: 'Điểm 1.2 / 5',
      tempAvg: '38.7°C',
      rumination: '54 nhịp/phút'
    },
    specificFeature: {
      label1: 'Cảnh báo động dục AI',
      val1: 'Bò #VN-2419 nhảy chồm (3 lần)',
      label2: 'Khuyến nghị AI',
      val2: 'Lập lịch phối giống ngay',
      label3: 'Máng cấp cám tinh',
      val3: 'Cấp chuẩn 3.2 kg/con/ngày'
    },
    pos2d: { x: 875, y: 260, dirAngle: 180, fovArc: 80 }
  },
  {
    id: 'h-cam-6',
    code: 'CAM 6',
    name: 'Cửa Cuốn Đầu Hồi & Tổng Đàn',
    barnType: 'housing',
    barnNumber: '01',
    zone: 'Cửa Cuốn Đầu Hồi Tây · Tuyến Xe TMR Ra Vào',
    streamUrl: '/media/demo_seg.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.46:554/h264/ch1/main',
    functionDesc: 'Kiểm đếm tổng đàn & Kiểm soát an ninh cửa xe TMR ra vào chuồng',
    cowCount: {
      total: 210,
      subDetail: 'Tổng kiểm đếm toàn phân chuồng',
      density: 'Chuồng B-01 tiêu chuẩn'
    },
    healthMetrics: {
      statusRate: '98.1% Toàn đàn khỏe',
      locomotionScore: '1 con cần theo dõi',
      tempAvg: '38.5°C',
      rumination: 'Đều đặn 24/7'
    },
    specificFeature: {
      label1: 'Kiểm đếm tổng đàn',
      val1: '210 / 210 con có mặt',
      label2: 'An ninh cửa đầu hồi',
      val2: 'Cửa cuốn mở an toàn',
      label3: 'Khử trùng xe rải TMR',
      val3: 'Đã phun sát trùng bánh xe'
    },
    pos2d: { x: 100, y: 180, dirAngle: 35, fovArc: 80 }
  },

  // 6 CAMERAS CHO CHUỒNG VẮT SỮA
  {
    id: 'm-cam-1',
    code: 'CAM 1',
    name: 'Robot Vắt Sữa DeLaval VMS',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 1 · Cũi Robot Vắt Sữa AMS DeLaval VMS',
    streamUrl: '/media/demo_eartag.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.51:554/h264/ch1/main',
    functionDesc: 'Gắn cốc hút laser 3D, làm sạch núm vú & phát hiện sớm viêm vú',
    cowCount: {
      total: 2,
      subDetail: 'Đang vắt: Bò #TH-0842 & #TH-1092',
      density: 'Buồng cách ly vô trùng'
    },
    healthMetrics: {
      statusRate: '100% Khỏe mạnh',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.5°C (Thân nhiệt vú)',
      rumination: 'Nhai nhẹ khi vắt'
    },
    specificFeature: {
      label1: 'Lưu lượng sữa AMS',
      val1: '2.95 Lít / phút',
      label2: 'Cốc hút laser 3D',
      val2: 'Gắn chuẩn xác 100%',
      label3: 'Tầm soát viêm vú',
      val3: 'Không viêm vú (SCC < 120k)'
    },
    pos2d: { x: 225, y: 85, dirAngle: 90, fovArc: 70 }
  },
  {
    id: 'm-cam-2',
    code: 'CAM 2',
    name: 'Sân Chờ Vắt Sữa & Cửa Lùa',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 2 · Sân Chờ Vắt Sữa & Cửa Lùa Tự Động',
    streamUrl: '/media/demo_pose.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.52:554/h264/ch1/main',
    functionDesc: 'Giám sát mật độ dồn đàn, thời gian bò chờ vắt & điều khiển cửa lùa thông minh',
    cowCount: {
      total: 26,
      subDetail: '25 con bình thường · 1 con đau chân',
      density: '1.2 m²/con'
    },
    healthMetrics: {
      statusRate: 'CẢNH BÁO QUÈ CHÂN',
      locomotionScore: 'Điểm 3.8 / 5 [Bò #0842]',
      isLocomotionAlert: true,
      tempAvg: '38.8°C (Hơi sốt nhẹ)',
      rumination: '42 nhịp/phút (Hơi giảm)'
    },
    specificFeature: {
      label1: 'Mật độ dồn đàn',
      val1: '1.2 m²/con (Thông thoáng)',
      label2: 'Thời gian chờ TB',
      val2: '18 phút / ca vắt',
      label3: 'Cửa lùa đàn tự động',
      val3: 'Tiến 0.5m/phút êm ái'
    },
    pos2d: { x: 460, y: 95, dirAngle: 45, fovArc: 75 }
  },
  {
    id: 'm-cam-3',
    code: 'CAM 3',
    name: 'Cổng Tách Đàn 3 Ngả PLC',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 3 · Cổng Tách Đàn 3 Ngả Khí Nén Tự Động',
    streamUrl: '/media/demo_tracking.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.53:554/h264/ch1/main',
    functionDesc: 'Đọc RFID & Giám sát phân luồng tự động 3 ngả: Chuồng nuôi / Bệnh xá / Phối giống',
    cowCount: {
      total: 8,
      subDetail: 'Lưu lượng 1 con / 12 giây',
      density: 'Cửa phân làn đơn'
    },
    healthMetrics: {
      statusRate: '96.0% Đạt tiêu chuẩn',
      locomotionScore: 'Đã phát hiện 1 ca què',
      tempAvg: '38.6°C',
      rumination: 'Không ghi nhận'
    },
    specificFeature: {
      label1: 'Luồng 1 (Chuồng nuôi)',
      val1: 'MỞ (Bò khỏe mạnh)',
      label2: 'Luồng 2 (Bệnh xá)',
      val2: 'ĐÃ GẠT TÁCH BÒ #0842',
      label3: 'Áp suất khí nén PLC',
      val3: '6.2 Bar (Chuẩn)'
    },
    pos2d: { x: 735, y: 160, dirAngle: 0, fovArc: 70 }
  },
  {
    id: 'm-cam-4',
    code: 'CAM 4',
    name: 'Bệnh Xá & Bàn Ép Gọt Móng',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 4 · Bệnh Xá Cách Ly & Khám Móng Chân',
    streamUrl: '/media/demo_box.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.54:554/h264/ch1/main',
    functionDesc: 'Giám sát quy trình gọt móng thủy lực, dán guốc gỗ & theo dõi bò bệnh cách ly',
    cowCount: {
      total: 3,
      subDetail: '3 con đang trong phác đồ điều trị',
      density: 'Mỗi con 1 ô riêng'
    },
    healthMetrics: {
      statusRate: 'Đang theo dõi điều trị',
      locomotionScore: 'Bò #0711 đã dán guốc',
      tempAvg: '38.4°C (Ổn định)',
      rumination: '52 nhịp/phút'
    },
    specificFeature: {
      label1: 'Bàn ép móng thủy lực',
      val1: 'Đang xử lý dán guốc #0842',
      label2: 'Thời gian lưu trú',
      val2: 'Ngày 2/4 (Tiến triển tốt)',
      label3: 'Phác đồ điều trị',
      val3: 'Gọt móng + Kháng sinh xịt'
    },
    pos2d: { x: 715, y: 335, dirAngle: 45, fovArc: 70 }
  },
  {
    id: 'm-cam-5',
    code: 'CAM 5',
    name: 'Bồn Lạnh 10.000L & Hệ Thống CIP',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 5 · Phòng Bồn Trữ Lạnh & Trạm Súc Rửa CIP',
    streamUrl: '/media/demo_depth.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.55:554/h264/ch1/main',
    functionDesc: 'Giám sát nhiệt độ bảo quản sữa lạnh 3.8°C & Chu trình súc rửa vô trùng CIP',
    cowCount: {
      total: 0,
      subDetail: 'Khu vực bồn sữa vô trùng',
      density: 'Không có bò'
    },
    healthMetrics: {
      statusRate: '100% Đạt an toàn VSTP',
      locomotionScore: 'N/A',
      tempAvg: 'Sữa lạnh: 3.8°C',
      rumination: 'N/A'
    },
    specificFeature: {
      label1: 'Nhiệt độ bồn sữa',
      val1: '3.8°C (Đạt chuẩn < 4°C)',
      label2: 'Thể tích sữa hiện tại',
      val2: '8.450 L / 10.000 L',
      label3: 'Hệ thống CIP tự động',
      val3: 'Sẵn sàng súc rửa sau ca'
    },
    pos2d: { x: 120, y: 345, dirAngle: 25, fovArc: 70 }
  },
  {
    id: 'm-cam-6',
    code: 'CAM 6',
    name: 'Hành Lang Hồi Chuồng & Hố Sát Trùng',
    barnType: 'milking',
    barnNumber: '01',
    zone: 'Khu 6 · Lối Hồi Chuồng, Hố Nhúng Móng CuSO4 & Cửa 1 Chiều',
    streamUrl: '/media/demo_seg.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.56:554/h264/ch1/main',
    functionDesc: 'Kiểm soát bò đi qua hố sát trùng móng CuSO4 & Chống quay đầu sau vắt',
    cowCount: {
      total: 18,
      subDetail: '18 con đang di chuyển trật tự',
      density: 'Lưu thông ổn định'
    },
    healthMetrics: {
      statusRate: '98.5% Bình thường',
      locomotionScore: 'Tốc độ di chuyển đều',
      tempAvg: '38.5°C',
      rumination: 'Không ghi nhận'
    },
    specificFeature: {
      label1: 'Hố nhúng móng CuSO4',
      val1: 'Dung dịch CuSO4 5% đầy',
      label2: 'Lưu lượng hồi chuồng',
      val2: '18 con / phút',
      label3: 'Cổng chống quay đầu',
      val3: 'Chốt 1 chiều đóng chuẩn'
    },
    pos2d: { x: 470, y: 365, dirAngle: 10, fovArc: 75 }
  }
];

const CAMERAS_STORAGE_KEY = 'cow_cameras_v7';
const BARN_NAMES_STORAGE_KEY = 'cow_barn_names_v1';

export const DEFAULT_BARN_NAMES: Record<string, string> = {
  'housing-01': 'Chuồng Nuôi Bò Sữa Cao Sản 01',
  'housing-02': 'Chuồng Nuôi Bò Hậu Bị 02',
  'housing-03': 'Chuồng Nuôi Bò Đang Vắt 03',
  'housing-04': 'Chuồng Nuôi Bò Cạn Sữa 04',
  'milking-01': 'Chuồng Vắt Sữa Tự Động AMS 01',
  'milking-02': 'Chuồng Vắt Sữa Xương Cá 02',
  'milking-03': 'Chuồng Vắt Sữa Xoay Vòng 03',
  'milking-04': 'Chuồng Vắt Sữa Song Song 04'
};

// Event to notify listeners of camera store updates
export const CAMERA_UPDATE_EVENT = 'cow_camera_store_updated';

export function getStoredCameras(): CameraDef[] {
  try {
    const raw = localStorage.getItem(CAMERAS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge custom cameras with DEFAULT_CAMERAS to guarantee updated coordinates & functions
        const customCams = parsed.filter((c: CameraDef) => !DEFAULT_CAMERAS.some(d => d.id === c.id));
        return [...DEFAULT_CAMERAS, ...customCams];
      }
    }
  } catch (e) {
    console.warn('Failed to parse stored cameras', e);
  }
  return DEFAULT_CAMERAS;
}

export function saveStoredCameras(cameras: CameraDef[]): void {
  try {
    localStorage.setItem(CAMERAS_STORAGE_KEY, JSON.stringify(cameras));
    window.dispatchEvent(new Event(CAMERA_UPDATE_EVENT));
  } catch (e) {
    console.warn('Failed to save cameras', e);
  }
}

export function addCustomCamera(cam: {
  name: string;
  barnType: BarnType;
  barnNumber: string;
  zone: string;
  rtspUrl: string;
  aiFunction: string;
}): CameraDef {
  const existing = getStoredCameras();
  const barnCams = existing.filter(c => c.barnType === cam.barnType && c.barnNumber === cam.barnNumber);
  const nextNum = barnCams.length + 1;
  const code = `CAM ${nextNum}`;

  // Choose sensible default coordinates based on nextNum
  const x = 200 + ((nextNum * 110) % 650);
  const y = 150 + ((nextNum * 65) % 280);

  // Available local demo video fallbacks for smooth in-browser playback
  const sampleVideos = [
    '/media/demo_4in1.mp4',
    '/media/demo_behavior.mp4',
    '/media/demo_box.mp4',
    '/media/demo_depth.mp4',
    '/media/demo_eartag.mp4',
    '/media/demo_pose.mp4',
    '/media/demo_seg.mp4',
    '/media/demo_tracking.mp4'
  ];
  const streamUrl = sampleVideos[nextNum % sampleVideos.length];

  const newCam: CameraDef = {
    id: `cam-custom-${Date.now()}`,
    code,
    name: cam.name,
    barnType: cam.barnType,
    barnNumber: cam.barnNumber,
    zone: cam.zone || `Khu vực phân ban ${code}`,
    streamUrl,
    rtspUrl: cam.rtspUrl,
    functionDesc: cam.aiFunction,
    cowCount: {
      total: 25 + Math.floor(Math.random() * 20),
      subDetail: 'Đang theo dõi tự động theo luồng RTSP',
      density: '0.85 m²/con'
    },
    healthMetrics: {
      statusRate: '98.0% Bình thường',
      locomotionScore: 'Điểm 1.2 / 5',
      tempAvg: '38.5°C',
      rumination: '56 nhịp/phút'
    },
    specificFeature: {
      label1: 'Luồng RTSP IP',
      val1: cam.rtspUrl.length > 25 ? cam.rtspUrl.substring(0, 22) + '...' : cam.rtspUrl,
      label2: 'Chức năng AI',
      val2: cam.aiFunction,
      label3: 'Trạng thái',
      val3: 'Đang kết nối trực tuyến'
    },
    pos2d: {
      x,
      y,
      dirAngle: (nextNum * 60) % 360,
      fovArc: 65
    }
  };

  const updated = [newCam, ...existing];
  saveStoredCameras(updated);
  return newCam;
}

export function deleteStoredCamera(id: string): void {
  const existing = getStoredCameras();
  const updated = existing.filter(c => c.id !== id);
  saveStoredCameras(updated);
}

export function getStoredBarnNames(): Record<string, string> {
  try {
    const raw = localStorage.getItem(BARN_NAMES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return { ...DEFAULT_BARN_NAMES, ...parsed };
      }
    }
  } catch (e) {
    console.warn('Failed to parse barn names', e);
  }
  return DEFAULT_BARN_NAMES;
}

export function saveStoredBarnNames(names: Record<string, string>): void {
  try {
    localStorage.setItem(BARN_NAMES_STORAGE_KEY, JSON.stringify(names));
  } catch (e) {
    console.warn('Failed to save barn names', e);
  }
}
