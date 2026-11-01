export type BarnType = 'housing' | 'milking';

export interface CameraInstallSpecs {
  mountHeight: string;      // Độ cao lắp đặt (VD: "Cao 4.5m · Xà kèo dãy Bắc")
  tiltAngle: string;        // Góc chúc xuống (VD: "Chúc xuống 22° (Pitch -22°)")
  directionDesc: string;    // Hướng lắp (VD: "Hướng Đông 0° · Chiếu dọc khoang A")
  lensFov: string;          // Ống kính & Góc mở (VD: "Ống kính 2.8mm · Ngang 106°")
  coverageDim: string;      // Kích thước bao phủ (VD: "Dài 42.8m × Rộng 10.0m (428 m²)")
  coverageStatus: string;   // Đánh giá độ phủ (VD: "Bao trọn 100% 3 hàng ô nằm + Giao thoa 3m")
  floorRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  alertBadgePos?: {
    x: number;
    y: number;
  };
}

export interface CameraDef {
  id: string;
  code: string;
  name: string;
  barnType: BarnType;
  barnNumber: string;
  segment?: string;
  zone: string;
  streamUrl: string; // Video camera thực tế RAW (sạch, KHÔNG CÓ AI overlay)
  aiStreamUrl?: string; // Video AI Detect (CÓ AI overlay: Bounding Box, khung định danh cá thể)
  rtspUrl?: string;
  status?: 'online' | 'offline' | 'error';
  functionDesc: string;
  installSpecs: CameraInstallSpecs;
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
    dirAngle: number; // in degrees (0 = East, 180 = West, 90 = South, 270 = North)
    fovArc: number;   // beam span in degrees
  };
}

export const DEFAULT_CAMERAS: CameraDef[] = [
  // =========================================================================
  // MA TRẬN 24 CAMERA AI GIÁM SÁT TOÀN DIỆN CHO CHUỒNG 166M × 33.3M (PHƯƠNG ÁN B + C)
  // • Rút ngắn cự ly nhận diện hành lang ăn xuống ~27m (soi rõ thẻ tai, không bị che khuất)
  // • 4 camera chuyên dụng soi trực diện máng nước phao cơ & trạm chổi massage tại 3 Crossover
  // =========================================================================

  // -------------------------------------------------------------------------
  // DÃY 1 (BẮC): 4 CAMERA DÃY Ô NẰM ĐỆM CÁT BẮC (3 HÀNG Ô · RỘNG 10.0M × DÀI 166M)
  // Lắp tại đầu hồi (x=36, 1660) & Mốc 83m (x=835, 895) ở H = 4.5m, chúc 22°
  // -------------------------------------------------------------------------
  {
    id: 'h-cam-01',
    code: 'CAM 01',
    name: '3 Hàng Ô Nằm Bắc · Khoang A (0 - 43m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang A (0 - 43m · Dãy Ô Nằm Bắc)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Bắc · Khoang A & Crossover 1',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.101:554/h264/ch1/main',
    functionDesc: 'Giám sát thời gian nằm nhai lại, thân nhiệt & phát hiện bò nằm sốt/kẹt ô (38 ô Bắc A)',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn xà kèo thép đầu hồi Tây)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc theo 3 hàng ô nằm Khoang A)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.8m × Rộng 10.0m (428 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Bắc Khoang A · Đối đầu CAM 02 tại Mốc 40m',
      floorRect: { x: 22, y: 18, width: 425, height: 98 }
    },
    cowCount: {
      total: 38,
      subDetail: '34 con đang nằm nhai lại · 4 con đứng',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '99.2% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '61 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.8m × 10.0m (Phủ trọn 3 hàng ô)',
      label3: 'Thời gian nằm nghỉ TB',
      val3: '13.2 giờ / ngày (Đạt chuẩn)'
    },
    pos2d: { x: 36, y: 69, dirAngle: 0, fovArc: 92 }
  },
  {
    id: 'h-cam-02',
    code: 'CAM 02',
    name: '3 Hàng Ô Nằm Bắc · Khoang B (40 - 83m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang B (40 - 83m · Dãy Ô Nằm Bắc)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Bắc · Khoang B & Chổi Xoay #1',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.102:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây đối đầu CAM 01: Xóa điểm mù gầm rào & soi trạm chổi massage #1',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn cột kèo thép Mốc 83m giữa chuồng)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc 3 hàng ô Bắc về Mốc 40m đối đầu CAM 01)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.5m × Rộng 10.0m (425 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Bắc Khoang B · Đối đầu xóa điểm mù với CAM 01',
      floorRect: { x: 420, y: 18, width: 425, height: 98 }
    },
    cowCount: {
      total: 37,
      subDetail: '32 con nằm nghỉ · 5 con cọ chổi & uống nước',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '97.4% (1 ca nghi sốt #1042)',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.6°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.5m × 10.0m (Đối đầu CAM 01)',
      label3: 'Cảnh báo phát hiện',
      val3: 'Bò #1042 nằm nghiêng thở nhanh'
    },
    pos2d: { x: 835, y: 69, dirAngle: 180, fovArc: 92 }
  },
  {
    id: 'h-cam-03',
    code: 'CAM 03',
    name: '3 Hàng Ô Nằm Bắc · Khoang C (83 - 127m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang C (83 - 127m · Dãy Ô Nằm Bắc)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Bắc · Khoang C & Crossover 3',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.103:554/h264/ch1/main',
    functionDesc: 'Theo dõi hành vi nằm nghỉ, nhai lại & phát hiện nhảy đè tại lối sang ngang Mốc 126m',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn cột kèo Đông Mốc 83m giữa chuồng)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc 3 hàng ô nằm Bắc Khoang C tới Mốc 126m)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.0m × Rộng 10.0m (420 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Bắc Khoang C · Đối đầu CAM 04 tại Mốc 126m',
      floorRect: { x: 885, y: 18, width: 425, height: 98 }
    },
    cowCount: {
      total: 36,
      subDetail: '33 con nằm nghỉ · 3 con đứng',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '99.0% Ổn định',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '60 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.0m × 10.0m (Phủ kín 100% khoang)',
      label3: 'Chất lượng đệm cát',
      val3: 'Khô ráo, độ ẩm < 9%'
    },
    pos2d: { x: 895, y: 69, dirAngle: 0, fovArc: 92 }
  },
  {
    id: 'h-cam-04',
    code: 'CAM 04',
    name: '3 Hàng Ô Nằm Bắc · Khoang D (126 - 166m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang D (126 - 166m · Dãy Ô Nằm Bắc)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Bắc · Khoang D (Đầu Đông)',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.104:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ đầu hồi Đông về Mốc 126m đối đầu CAM 03: Khép kín 100% dãy đệm cát Bắc',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn xà kèo thép đầu hồi Đông)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc 3 hàng ô về Mốc 126m đối đầu CAM 03)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 40.3m × Rộng 10.0m (403 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Bắc Khoang D · Đối đầu xóa điểm mù với CAM 03',
      floorRect: { x: 1275, y: 18, width: 405, height: 98 }
    },
    cowCount: {
      total: 35,
      subDetail: '31 con nằm nghỉ · 4 con đứng',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '98.8% Tốt',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '40.3m × 10.0m (Đối đầu CAM 03)',
      label3: 'Bò nằm sai tư thế',
      val3: '0 ca phát hiện'
    },
    pos2d: { x: 1660, y: 69, dirAngle: 180, fovArc: 92 }
  },

  // -------------------------------------------------------------------------
  // DÃY 2 (TRUNG BẮC): 6 CAMERA RÀO ĂN HEADLOCK & LỐI CÀO PHÂN BẮC (CỰ LY NGẮN ~27M)
  // Chia 3 cặp đối đầu (0° ↔ 180°) — Bắt nét 100% thẻ tai & dáng đi, không bị bò che bò
  // -------------------------------------------------------------------------
  {
    id: 'h-cam-05',
    code: 'CAM 05',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 1 (0 - 28m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 1 (0 - 28m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 1',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.105:554/h264/ch1/main',
    functionDesc: 'Cự ly gần 28m: Soi dáng đi phát hiện què chân (Sprecher 1-5), đọc số thẻ tai OCR & độ dày cỏ TMR',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Xà kèo thép đầu hồi Tây Bắc)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang ăn Bắc từ 0m đến 28m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Lối cào phân + Rào ăn Đoạn 1 · Đối đầu CAM 06',
      floorRect: { x: 22, y: 118, width: 260, height: 42 }
    },
    cowCount: {
      total: 22,
      subDetail: '18 con đứng ăn tại rào · 4 con đi lại',
      density: '0.85 m²/con'
    },
    healthMetrics: {
      statusRate: 'CẢNH BÁO QUÈ CHÂN (#0821)',
      locomotionScore: 'Điểm 3.8 / 5 (Bò #0821 gù lưng)',
      isLocomotionAlert: true,
      tempAvg: '38.6°C',
      rumination: '56 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Cự ly nhận diện vàng',
      val2: '28.0m × 6.7m (Nét từng khớp chân)',
      label3: 'Cảnh báo AI phát hiện',
      val3: 'Bò #0821 khập khiễng chân sau phải'
    },
    pos2d: { x: 36, y: 138, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-06',
    code: 'CAM 06',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 2 (28 - 56m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 2 (28 - 56m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 2',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.106:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây cự ly 27m đối đầu CAM 05: Soi sườn bò, đo độ dày cỏ TMR & rào ăn Crossover 1',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo thép Mốc 55m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Bắc về 28m đối đầu CAM 05)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 2 + Crossover 1 · Đối đầu CAM 05',
      floorRect: { x: 280, y: 118, width: 280, height: 42 }
    },
    cowCount: {
      total: 24,
      subDetail: '20 con đứng ăn · 4 con đi qua lối rẽ',
      density: '0.82 m²/con'
    },
    healthMetrics: {
      statusRate: '98.5% Bình thường',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 05)',
      label3: 'Độ dày cỏ TMR',
      val3: 'Đều 4.6cm'
    },
    pos2d: { x: 550, y: 138, dirAngle: 180, fovArc: 88 }
  },
  {
    id: 'h-cam-07',
    code: 'CAM 07',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 3 (56 - 83m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 3 (56 - 83m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 3',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.107:554/h264/ch1/main',
    functionDesc: 'Chiếu dọc hướng Đông từ Mốc 56m tới Mốc 83m: Giám sát bò ăn tại rào & phát hiện bước chân lệch',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 56m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang Bắc tới Mốc 83m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 27.5m × Rộng 6.7m (184 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 3 tới Mốc 83m · Đối đầu CAM 08',
      floorRect: { x: 560, y: 118, width: 280, height: 42 }
    },
    cowCount: {
      total: 23,
      subDetail: '19 con đứng ăn · 4 con di chuyển',
      density: '0.84 m²/con'
    },
    healthMetrics: {
      statusRate: '99.0% Tốt',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '27.5m × 6.7m (Đối đầu CAM 08)',
      label3: 'Cánh cào phân tự động',
      val3: 'Vận hành êm 2.0m/phút'
    },
    pos2d: { x: 580, y: 138, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-08',
    code: 'CAM 08',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 4 (83 - 110m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 4 (83 - 110m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 4',
    status: 'offline',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.108:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ Mốc 110m về Mốc 83m đối đầu CAM 07: Soi sườn bò ăn & tiếp cận máng nước giữa',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 110m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Bắc về Mốc 83m đối đầu CAM 07)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 27.5m × Rộng 6.7m (184 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 4 · Đối đầu CAM 07',
      floorRect: { x: 840, y: 118, width: 280, height: 42 }
    },
    cowCount: {
      total: 25,
      subDetail: '21 con đứng ăn · 4 con di chuyển',
      density: '0.83 m²/con'
    },
    healthMetrics: {
      statusRate: '98.8% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.5°C',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '27.5m × 6.7m (Đối đầu CAM 07)',
      label3: 'Độ dày cỏ TMR',
      val3: 'Đầy đủ 4.8cm'
    },
    pos2d: { x: 1110, y: 138, dirAngle: 180, fovArc: 88 }
  },
  {
    id: 'h-cam-09',
    code: 'CAM 09',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 5 (110 - 138m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 5 (110 - 138m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 5',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.109:554/h264/ch1/main',
    functionDesc: 'Chiếu dọc hướng Đông từ Mốc 110m tới Crossover 3 Mốc 126m: Theo dõi bò ăn & phát hiện sớm què chân',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 110m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang Bắc tới Mốc 138m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 5 + Crossover 3 · Đối đầu CAM 10',
      floorRect: { x: 1120, y: 118, width: 280, height: 42 }
    },
    cowCount: {
      total: 22,
      subDetail: '18 con đứng ăn · 4 con đi lại',
      density: '0.85 m²/con'
    },
    healthMetrics: {
      statusRate: '98.2% Tốt',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '57 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 10)',
      label3: 'Tình trạng rào headlock',
      val3: 'Hoạt động tốt 100%'
    },
    pos2d: { x: 1140, y: 138, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-10',
    code: 'CAM 10',
    name: 'Rào Ăn & Lối Cào Phân Bắc · Đoạn 6 (138 - 166m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 6 (138 - 166m · Rào Ăn Bắc)',
    zone: 'Lối Cào Phân Bắc + Rào Headlock & Nửa Máng TMR Bắc · Đoạn 6 (Đầu Đông)',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.110:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ đầu hồi Đông về Mốc 138m đối đầu CAM 09: Khép kín 100% hành lang ăn Bắc',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Gắn xà kèo thép đầu hồi Đông Bắc)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Bắc về 138m đối đầu CAM 09)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 6 tới Cửa Đông 166m',
      floorRect: { x: 1400, y: 118, width: 280, height: 42 }
    },
    cowCount: {
      total: 20,
      subDetail: '16 con đứng ăn · 4 con di chuyển',
      density: '0.88 m²/con'
    },
    healthMetrics: {
      statusRate: '98.9% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 09)',
      label3: 'Lượng cỏ TMR cuối dãy',
      val3: 'Đầy đủ 4.7cm'
    },
    pos2d: { x: 1660, y: 138, dirAngle: 180, fovArc: 88 }
  },

  // -------------------------------------------------------------------------
  // DÃY 3 (TRUNG NAM): 6 CAMERA RÀO ĂN HEADLOCK & LỐI CÀO PHÂN NAM (CỰ LY NGẮN ~27M)
  // Chia 3 cặp đối đầu (0° ↔ 180°) — Bắt nét 100% thẻ tai & dáng đi, không bị bò che bò
  // -------------------------------------------------------------------------
  {
    id: 'h-cam-11',
    code: 'CAM 11',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 1 (0 - 28m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 1 (0 - 28m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 1',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.111:554/h264/ch1/main',
    functionDesc: 'Cự ly gần 28m: Soi dáng đi hành lang Nam, nhận diện số tai OCR & thể trạng BCS',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Xà kèo thép đầu hồi Tây Nam)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang ăn Nam từ 0m đến 28m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 1 Nam · Đối đầu CAM 12',
      floorRect: { x: 22, y: 210, width: 260, height: 42 }
    },
    cowCount: {
      total: 21,
      subDetail: '17 con đứng ăn · 4 con đi lại',
      density: '0.86 m²/con'
    },
    healthMetrics: {
      statusRate: '98.5% Bình thường',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 12)',
      label3: 'Thể trạng đàn BCS TB',
      val3: '3.25 / 5.0 (Chuẩn)'
    },
    pos2d: { x: 36, y: 230, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-12',
    code: 'CAM 12',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 2 (28 - 56m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 2 (28 - 56m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 2',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.112:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây đối đầu CAM 11: Đo thời gian ăn tại rào Nam & Crossover 1',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 55m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Nam về 28m đối đầu CAM 11)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 2 Nam · Đối đầu CAM 11',
      floorRect: { x: 280, y: 210, width: 280, height: 42 }
    },
    cowCount: {
      total: 23,
      subDetail: '19 con đứng ăn · 4 con đi qua lối rẽ',
      density: '0.84 m²/con'
    },
    healthMetrics: {
      statusRate: '98.8% Tốt',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.5°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 11)',
      label3: 'Thời gian đứng ăn TB',
      val3: '4.9 giờ / ngày'
    },
    pos2d: { x: 550, y: 230, dirAngle: 180, fovArc: 88 }
  },
  {
    id: 'h-cam-13',
    code: 'CAM 13',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 3 (56 - 83m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 3 (56 - 83m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 3',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.113:554/h264/ch1/main',
    functionDesc: 'Chiếu dọc hướng Đông từ Mốc 56m tới Mốc 83m: Soi dáng đi, rào ăn & máng nước giữa',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 56m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang Nam tới Mốc 83m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 27.5m × Rộng 6.7m (184 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 3 Nam · Đối đầu CAM 14',
      floorRect: { x: 560, y: 210, width: 280, height: 42 }
    },
    cowCount: {
      total: 24,
      subDetail: '20 con đứng ăn · 4 con di chuyển',
      density: '0.83 m²/con'
    },
    healthMetrics: {
      statusRate: '99.0% Tốt',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '60 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '27.5m × 6.7m (Đối đầu CAM 14)',
      label3: 'Độ sạch lối đi',
      val3: 'Đã cào phân tự động'
    },
    pos2d: { x: 580, y: 230, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-14',
    code: 'CAM 14',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 4 (83 - 110m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 4 (83 - 110m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 4',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.114:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ Mốc 110m về Mốc 83m đối đầu CAM 13: Phát hiện sớm bò đi khập khiễng nhẹ (#0549)',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 110m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Nam về Mốc 83m đối đầu CAM 13)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 27.5m × Rộng 6.7m (184 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 4 Nam · Đối đầu CAM 13',
      floorRect: { x: 840, y: 210, width: 280, height: 42 }
    },
    cowCount: {
      total: 23,
      subDetail: '19 con đứng ăn · 4 con di chuyển',
      density: '0.84 m²/con'
    },
    healthMetrics: {
      statusRate: '96.8% (Nghi ngờ #0549 bước lệch)',
      locomotionScore: 'Điểm 2.4 / 5 (Theo dõi #0549)',
      tempAvg: '38.6°C',
      rumination: '56 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '27.5m × 6.7m (Đối đầu CAM 13)',
      label3: 'Phát hiện AI',
      val3: 'Bò #0549 bước chân sau chưa đều'
    },
    pos2d: { x: 1110, y: 230, dirAngle: 180, fovArc: 88 }
  },
  {
    id: 'h-cam-15',
    code: 'CAM 15',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 5 (110 - 138m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 5 (110 - 138m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 5',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.115:554/h264/ch1/main',
    functionDesc: 'Chiếu dọc hướng Đông từ Mốc 110m tới Crossover 3 Mốc 126m: Soi dáng đi & lượng cỏ máng ăn Nam',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Cột kèo Mốc 110m)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang Nam tới Mốc 138m)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 5 Nam · Đối đầu CAM 16',
      floorRect: { x: 1120, y: 210, width: 280, height: 42 }
    },
    cowCount: {
      total: 21,
      subDetail: '17 con đứng ăn · 4 con đi lại',
      density: '0.86 m²/con'
    },
    healthMetrics: {
      statusRate: '98.5% Bình thường',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 16)',
      label3: 'Độ dày cỏ TMR',
      val3: 'Đầy đủ 4.8cm'
    },
    pos2d: { x: 1140, y: 230, dirAngle: 0, fovArc: 88 }
  },
  {
    id: 'h-cam-16',
    code: 'CAM 16',
    name: 'Rào Ăn & Lối Cào Phân Nam · Đoạn 6 (138 - 166m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Đoạn 6 (138 - 166m · Rào Ăn Nam)',
    zone: 'Lối Cào Phân Nam + Rào Headlock & Nửa Máng TMR Nam · Đoạn 6 (Đầu Đông)',
    status: 'error',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.116:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ đầu hồi Đông Nam về Mốc 138m đối đầu CAM 15: Khép kín 100% rào ăn Nam',
    installSpecs: {
      mountHeight: 'Cao 3.8m (Gắn xà kèo thép đầu hồi Đông Nam)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc hành lang Nam về 138m đối đầu CAM 15)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 28.0m × Rộng 6.7m (188 m²)',
      coverageStatus: 'Bao trọn 100% Đoạn 6 Nam tới Cửa Đông 166m',
      floorRect: { x: 1400, y: 210, width: 280, height: 42 }
    },
    cowCount: {
      total: 19,
      subDetail: '15 con đứng ăn · 4 con di chuyển',
      density: '0.88 m²/con'
    },
    healthMetrics: {
      statusRate: '98.8% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.8m · Chúc -20° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '28.0m × 6.7m (Đối đầu CAM 15)',
      label3: 'Tình trạng mặt sàn',
      val3: 'Đã cào sạch phân'
    },
    pos2d: { x: 1660, y: 230, dirAngle: 180, fovArc: 88 }
  },

  // -------------------------------------------------------------------------
  // DÃY 4 (NAM): 4 CAMERA DÃY Ô NẰM ĐỆM CÁT NAM (3 HÀNG Ô · RỘNG 10.0M × DÀI 166M)
  // Lắp tại đầu hồi (x=36, 1660) & Mốc 83m (x=835, 895) ở H = 4.5m, chúc 22°
  // -------------------------------------------------------------------------
  {
    id: 'h-cam-17',
    code: 'CAM 17',
    name: '3 Hàng Ô Nằm Nam · Khoang A (0 - 43m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang A (0 - 43m · Dãy Ô Nằm Nam)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Nam · Khoang A & Crossover 1',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.117:554/h264/ch1/main',
    functionDesc: 'Giám sát giấc ngủ, thời gian nằm nhai lại & máng nước Nam Mốc 40m',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn xà kèo thép đầu hồi Tây Nam)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc 3 hàng ô nằm Nam Khoang A)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.8m × Rộng 10.0m (428 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Nam Khoang A · Đối đầu CAM 18 tại Mốc 40m',
      floorRect: { x: 22, y: 251, width: 425, height: 98 }
    },
    cowCount: {
      total: 36,
      subDetail: '32 con đang nằm nghỉ · 4 con đứng',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '99.0% Rất tốt',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '60 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.8m × 10.0m (Phủ kín 100% khoang)',
      label3: 'Chỉ số thoải mái SCI',
      val3: '89.5% (Đạt chuẩn > 85%)'
    },
    pos2d: { x: 36, y: 300, dirAngle: 0, fovArc: 92 }
  },
  {
    id: 'h-cam-18',
    code: 'CAM 18',
    name: '3 Hàng Ô Nằm Nam · Khoang B (40 - 83m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang B (40 - 83m · Dãy Ô Nằm Nam)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Nam · Khoang B & Crossover Giữa',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.118:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây đối đầu CAM 17: Theo dõi đàn nghỉ ngơi & máng nước Mốc 40m',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn cột kèo Nam Mốc 83m giữa chuồng)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc 3 hàng ô Nam về Mốc 40m đối đầu CAM 17)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.5m × Rộng 10.0m (425 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Nam Khoang B · Đối đầu xóa điểm mù với CAM 17',
      floorRect: { x: 420, y: 251, width: 425, height: 98 }
    },
    cowCount: {
      total: 38,
      subDetail: '34 con nằm nghỉ · 4 con uống nước',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '98.8% Tốt',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.5m × 10.0m (Đối đầu CAM 17)',
      label3: 'Thời gian nằm nghỉ TB',
      val3: '12.9 giờ / ngày'
    },
    pos2d: { x: 835, y: 300, dirAngle: 180, fovArc: 92 }
  },
  {
    id: 'h-cam-19',
    code: 'CAM 19',
    name: '3 Hàng Ô Nằm Nam · Khoang C (83 - 127m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang C (83 - 127m · Dãy Ô Nằm Nam)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Nam · Khoang C & Trạm Chổi #2',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.119:554/h264/ch1/main',
    functionDesc: 'Chiếu dọc hướng Đông từ Mốc 83m tới Mốc 126m: Theo dõi 3 hàng ô nằm & trạm chổi #2',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn cột kèo Đông Nam Mốc 83m giữa chuồng)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc theo 3 hàng ô nằm Nam Khoang C)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 42.0m × Rộng 10.0m (420 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Nam Khoang C + Trạm chổi xoay #2 tại Mốc 126m',
      floorRect: { x: 885, y: 251, width: 425, height: 98 }
    },
    cowCount: {
      total: 37,
      subDetail: '31 con nằm nghỉ · 6 con cọ chổi & tương tác',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: 'NGHI NGỜ ĐỘNG DỤC (#0315)',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.7°C',
      rumination: '55 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Đông 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '42.0m × 10.0m (Đối đầu CAM 20 ở 126m)',
      label3: 'Phát hiện AI',
      val3: 'Bò #0315 nhảy đè bò khác tại trạm chổi'
    },
    pos2d: { x: 895, y: 300, dirAngle: 0, fovArc: 92 }
  },
  {
    id: 'h-cam-20',
    code: 'CAM 20',
    name: '3 Hàng Ô Nằm Nam · Khoang D (126 - 166m)',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Khoang D (126 - 166m · Dãy Ô Nằm Nam)',
    zone: 'Dãy 3 Hàng Ô Nằm Đệm Cát Nam · Khoang D (Đầu Đông)',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.120:554/h264/ch1/main',
    functionDesc: 'Chiếu ngược hướng Tây từ đầu hồi Đông Nam về Mốc 126m đối đầu CAM 19: Khép kín 100% chuồng 166m',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn xà kèo thép đầu hồi Đông Nam)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Tây 180° (Chiếu ngược dọc 3 hàng ô Nam về Mốc 126m đối đầu CAM 19)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106° (Dọc 58°)',
      coverageDim: 'Dài 40.3m × Rộng 10.0m (403 m²)',
      coverageStatus: 'Bao trọn 100% 3 hàng ô Nam Khoang D · Đối đầu xóa điểm mù với CAM 19',
      floorRect: { x: 1275, y: 251, width: 405, height: 98 }
    },
    cowCount: {
      total: 35,
      subDetail: '32 con nằm nghỉ · 3 con uống nước',
      density: '1 con / ô đệm cát'
    },
    healthMetrics: {
      statusRate: '99.1% Ổn định',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.4°C',
      rumination: '60 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -22° (Hướng Tây 180°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '40.3m × 10.0m (Đối đầu CAM 19)',
      label3: 'Tổng diện tích phủ chuồng',
      val3: '5.528 / 5.528 m² (Đạt 100% không điểm mù)'
    },
    pos2d: { x: 1660, y: 300, dirAngle: 180, fovArc: 92 }
  },

  // -------------------------------------------------------------------------
  // DÃY 5: 4 CAMERA CHUYÊN DỤNG LỐI SANG NGANG CROSSOVER & MÁNG NƯỚC / TRẠM CHỔI
  // Gắn trên dầm thép xà gồ tường biên chiếu dọc lối sang ngang, không vướng máng ăn TMR
  // Xóa sạch điểm mù xoay đầu, phát hiện 85% hành vi nhảy đè động dục & tần suất uống nước
  // -------------------------------------------------------------------------
  {
    id: 'h-cam-x01',
    code: 'CAM X-01',
    name: 'Crossover 1 (Mốc 40m Bắc) · Chổi Massage #1 & Máng Nước',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Crossover 1 (Mốc 40m · Lối Sang Ngang Tây Bắc)',
    zone: 'Lối Sang Ngang Crossover 1 · Trạm Chổi Xoay #1 & Cụm Máng Nước Phao Cơ Bắc',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.121:554/h264/ch1/main',
    functionDesc: 'Gắn dầm tường Bắc chiếu dọc Crossover 1: Đếm số lần cọ chổi, thời gian uống nước & phát hiện nhảy đè động dục sớm',
    installSpecs: {
      mountHeight: 'Cao 4.2m (Gắn dầm thép tường biên Bắc Mốc 40m)',
      tiltAngle: 'Chúc xuống 35° (Góc rộng soi trọn vẹn lối sang ngang 12m)',
      directionDesc: 'Hướng Nam 90° (Soi dọc Lối sang ngang Dãy Bắc qua Chổi #1 & Máng nước)',
      lensFov: 'Ống kính 2.8mm · Góc mở siêu rộng 110°',
      coverageDim: 'Rộng 3.0m × Dài 12.0m (36 m²)',
      coverageStatus: 'Bao trọn 100% Lối sang ngang Bắc Mốc 40m · Xóa triệt để điểm mù góc khuất',
      floorRect: { x: 420, y: 20, width: 30, height: 135 }
    },
    cowCount: {
      total: 12,
      subDetail: '6 con cọ chổi · 4 con uống nước · 2 con đi qua',
      density: 'Tập trung cao độ'
    },
    healthMetrics: {
      statusRate: 'THEO DÕI ĐỘNG DỤC (#1240)',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.8°C',
      rumination: '52 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.2m · Chúc -35° (Hướng Nam 90°)',
      label2: 'Chức năng AI chuyên biệt',
      val2: 'Phát hiện hành vi nhảy đè & Cọ chổi',
      label3: 'Tần suất uống nước',
      val3: 'Bình thường (6.2 lần/ngày)'
    },
    pos2d: { x: 435, y: 24, dirAngle: 90, fovArc: 85 }
  },
  {
    id: 'h-cam-x02',
    code: 'CAM X-02',
    name: 'Crossover 2 (Mốc 83m Bắc) · Máng Nước Đôi Inox Trung Tâm',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Crossover 2 (Mốc 83m Giữa · Lối Sang Ngang Trung Tâm Bắc)',
    zone: 'Lối Sang Ngang Trung Tâm Mốc 83m · Cụm Máng Nước Đôi Inox Dãy Bắc',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.122:554/h264/ch1/main',
    functionDesc: 'Gắn dầm tường Bắc soi trực diện cụm máng nước đôi trung tâm Bắc: Đo lưu lượng uống nước, phát hiện tranh giành & bò sốt khát nước',
    installSpecs: {
      mountHeight: 'Cao 4.2m (Gắn dầm thép tường biên Bắc Mốc 83m)',
      tiltAngle: 'Chúc xuống 30°',
      directionDesc: 'Hướng Nam 90° (Soi dọc Lối sang ngang Dãy Bắc qua Cụm máng nước đôi)',
      lensFov: 'Ống kính 2.8mm · Góc mở 106°',
      coverageDim: 'Rộng 4.0m × Dài 12.0m (48 m²)',
      coverageStatus: 'Bao trọn 100% Cụm máng nước trung tâm Bắc',
      floorRect: { x: 845, y: 20, width: 40, height: 135 }
    },
    cowCount: {
      total: 8,
      subDetail: '5 con đang uống nước · 3 con chờ',
      density: 'Ổn định'
    },
    healthMetrics: {
      statusRate: '99.2% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.5°C',
      rumination: '59 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.2m · Chúc -30° (Hướng Nam 90°)',
      label2: 'Chức năng AI',
      val2: 'Đo thời gian uống nước cá thể',
      label3: 'Phao cơ cấp nước',
      val3: 'Hoạt động tốt, nước đầy'
    },
    pos2d: { x: 865, y: 24, dirAngle: 90, fovArc: 85 }
  },
  {
    id: 'h-cam-x03',
    code: 'CAM X-03',
    name: 'Crossover 2 (Mốc 83m Nam) · Máng Nước Đôi Inox & Chuyển Đàn',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Crossover 2 (Mốc 83m Giữa · Lối Sang Ngang Trung Tâm Nam)',
    zone: 'Lối Sang Ngang Trung Tâm Mốc 83m · Cụm Máng Nước Đôi Inox Dãy Nam',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.123:554/h264/ch1/main',
    functionDesc: 'Gắn dầm tường Nam soi trực diện cụm máng nước đôi Nam & ngã tư chuyển đàn trung tâm: Giám sát mật độ dồn ứ',
    installSpecs: {
      mountHeight: 'Cao 4.2m (Gắn dầm thép tường biên Nam Mốc 83m)',
      tiltAngle: 'Chúc xuống 30°',
      directionDesc: 'Hướng Bắc 270° (Chiếu ngược lên Lối sang ngang Dãy Nam qua Cụm máng nước đôi)',
      lensFov: 'Ống kính 2.8mm · Góc mở 106°',
      coverageDim: 'Rộng 4.0m × Dài 12.0m (48 m²)',
      coverageStatus: 'Bao trọn 100% Cụm máng nước trung tâm Nam',
      floorRect: { x: 845, y: 215, width: 40, height: 135 }
    },
    cowCount: {
      total: 9,
      subDetail: '6 con đang uống nước · 3 con đi qua',
      density: 'Ổn định'
    },
    healthMetrics: {
      statusRate: '98.7% Tốt',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.5°C',
      rumination: '58 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.2m · Chúc -30° (Hướng Bắc 270°)',
      label2: 'Chức năng AI',
      val2: 'Giám sát lưu lượng uống nước & va chạm',
      label3: 'Tốc độ uống nước TB',
      val3: '14.2 lít / phút'
    },
    pos2d: { x: 865, y: 345, dirAngle: 270, fovArc: 85 }
  },
  {
    id: 'h-cam-x04',
    code: 'CAM X-04',
    name: 'Crossover 3 (Mốc 126m Nam) · Chổi Massage #2 & Máng Nước',
    barnType: 'housing',
    barnNumber: '01',
    segment: 'Crossover 3 (Mốc 126m · Lối Sang Ngang Đông Nam)',
    zone: 'Lối Sang Ngang Crossover 3 · Trạm Chổi Xoay #2 & Cụm Máng Nước Phao Cơ Nam',
    streamUrl: '/media/cbvd5_housing_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd100_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.124:554/h264/ch1/main',
    functionDesc: 'Gắn dầm tường Nam chiếu ngược Crossover 3: Giám sát trạm chổi massage #2, máng nước & hành vi nhảy đè động dục nửa Đông',
    installSpecs: {
      mountHeight: 'Cao 4.2m (Gắn dầm thép tường biên Nam Mốc 126m)',
      tiltAngle: 'Chúc xuống 35° (Góc rộng soi trọn vẹn lối sang ngang 12m)',
      directionDesc: 'Hướng Bắc 270° (Chiếu ngược lên Lối sang ngang Dãy Nam qua Chổi #2 & Máng nước)',
      lensFov: 'Ống kính 2.8mm · Góc mở siêu rộng 110°',
      coverageDim: 'Rộng 3.0m × Dài 12.0m (36 m²)',
      coverageStatus: 'Bao trọn 100% Lối sang ngang Nam Mốc 126m · Xóa triệt để điểm mù góc khuất',
      floorRect: { x: 1275, y: 215, width: 30, height: 135 }
    },
    cowCount: {
      total: 11,
      subDetail: '5 con cọ chổi · 4 con uống nước · 2 con đi qua',
      density: 'Tập trung cao độ'
    },
    healthMetrics: {
      statusRate: '99.1% Bình thường',
      locomotionScore: 'Điểm 1.0 / 5',
      tempAvg: '38.6°C',
      rumination: '56 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.2m · Chúc -35° (Hướng Bắc 270°)',
      label2: 'Chức năng AI',
      val2: 'Phát hiện nhảy đè & Cọ chổi',
      label3: 'Tần suất cọ chổi',
      val3: '4.8 lần / ngày'
    },
    pos2d: { x: 1290, y: 345, dirAngle: 270, fovArc: 85 }
  },
  // =========================================================================
  // 6 CAMERAS CHO TRUNG TÂM VẮT SỮA MÂM XOAY 72 CHỖ (ROTARY MILKING PARLOR)
  // =========================================================================
  {
    id: 'm-cam-1',
    code: 'CAM V-01',
    name: 'Sân Chờ Vắt Sữa & Cổng Dồn Bò',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 1 · Sân Chờ Vắt',
    zone: 'Khu 1 · Sân Chờ Vắt Sữa & Cổng Dồn Đàn Tự Động (280 con)',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.51:554/h264/ch1/main',
    functionDesc: 'Giám sát mật độ đàn dồn ứ, cổng dồn thủy lực di động & phát hiện bò stress nhiệt',
    installSpecs: {
      mountHeight: 'Cao 4.5m (Gắn góc Tây Bắc sân chờ)',
      tiltAngle: 'Chúc xuống 25° (Pitch -25°)',
      directionDesc: 'Hướng Đông Nam 42° (Soi chéo trung tâm sân chờ 280 con)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106°',
      coverageDim: 'Dài 24.0m × Rộng 18.0m (432 m²)',
      coverageStatus: 'Bao trọn 100% Sân chờ vắt sữa và Cổng dồn bò',
      floorRect: { x: 25, y: 22, width: 460, height: 325 },
      alertBadgePos: { x: 230, y: 180 }
    },
    cowCount: {
      total: 184,
      subDetail: 'Đang xếp hàng chờ vào ca vắt chiều',
      density: '1.4 m²/con'
    },
    healthMetrics: {
      statusRate: '98.0% Bình thường',
      locomotionScore: 'Điểm 1.1 / 5',
      tempAvg: '38.6°C',
      rumination: 'Nhai lại 52 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.5m · Chúc -25° (Góc 42°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '24.0m × 18.0m (432 m²)',
      label3: 'Cổng dồn bò',
      val3: 'Thủy lực di chuyển 0.5m/phút'
    },
    pos2d: { x: 360, y: 35, dirAngle: 90, fovArc: 95 }
  },
  {
    id: 'm-cam-2',
    code: 'CAM V-02',
    name: 'Lối Vào Mâm Xoay & Cửa Quét RFID',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 2 · Lối Vào Mâm Xoay',
    zone: 'Khu 2 · Cửa Dẫn Hướng & Cổng Đọc Thẻ Chip Tai RFID',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.52:554/h264/ch1/main',
    functionDesc: 'Đọc mã thẻ RFID tự động gán ID bò vào từng vị trí mâm xoay, phát hiện kẹt chân hoặc chậm bước',
    installSpecs: {
      mountHeight: 'Cao 3.2m (Gắn cổng dẫn hướng)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông Bắc 45° (Chiếu vào cửa bước lên mâm xoay)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 12.0m × Rộng 4.0m (48 m²)',
      coverageStatus: 'Bao trọn 100% Cổng vào và ăng-ten RFID',
      floorRect: { x: 495, y: 145, width: 160, height: 110 },
      alertBadgePos: { x: 575, y: 238 }
    },
    cowCount: {
      total: 6,
      subDetail: 'Lưu lượng qua cổng: 1 con / 8.5 giây',
      density: 'Đường dẫn 1 chiều'
    },
    healthMetrics: {
      statusRate: '100% Khớp RFID',
      locomotionScore: 'Bước chân êm ái',
      tempAvg: '38.5°C',
      rumination: 'Đang di chuyển'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.2m · Chúc -20° (Góc 45°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '12.0m × 4.0m (Lối vào mâm)',
      label3: 'Tốc độ nhận diện RFID',
      val3: '0.8s / cá thể'
    },
    pos2d: { x: 505, y: 130, dirAngle: 45, fovArc: 80 }
  },
  {
    id: 'm-cam-3',
    code: 'CAM V-03',
    name: 'Vị Trí Gắn Giác Hút & Bầu Vú Tây',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 3 · Vùng Gắn Giác Hút',
    zone: 'Khu 3 · Hố Thao Tác Trung Tâm & Vùng Gắn Giác Hút Tự Động',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.53:554/h264/ch1/main',
    functionDesc: 'Soi cận cảnh bầu vú, kiểm tra vệ sinh núm vú, phát hiện tuột giác hút (kick-off) trong 60s đầu',
    installSpecs: {
      mountHeight: 'Cao 2.8m (Gắn tay đòn hố nhân công)',
      tiltAngle: 'Chúc xuống 15° (Pitch -15°)',
      directionDesc: 'Hướng Đông 15° (Chiếu trực diện vào bầu vú bò)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 10.0m × Rộng 6.0m (60 m²)',
      coverageStatus: 'Bao trọn 100% Vùng chuẩn bị và gắn giác hút',
      floorRect: { x: 765, y: 140, width: 135, height: 115 },
      alertBadgePos: { x: 795, y: 250 }
    },
    cowCount: {
      total: 8,
      subDetail: 'Đang gắn giác hút: Bò #7612, #0517',
      density: 'Buồng xoay liên tục'
    },
    healthMetrics: {
      statusRate: 'CẢNH BÁO VIÊM VÚ (#7612)',
      locomotionScore: 'SCC > 850.000 cells/ml',
      tempAvg: '39.9°C (Vú sau trái)',
      rumination: 'Giảm nhai lại'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 2.8m · Chúc -15° (Hướng 15°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '10.0m × 6.0m (Soi bầu vú)',
      label3: 'Cảnh báo tự động',
      val3: 'Phát hiện rỉ sữa & tuột cốc'
    },
    pos2d: { x: 765, y: 195, dirAngle: 15, fovArc: 75 }
  },
  {
    id: 'm-cam-4',
    code: 'CAM V-04',
    name: 'Vòng Xoay Vắt Sữa Bán Nguyệt Đông',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 4 · Mâm Xoay 72 Chỗ',
    zone: 'Khu 4 · Vòng Mâm Xoay Bán Nguyệt Đông (Buồng 18 - 54)',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.54:554/h264/ch1/main',
    functionDesc: 'Giám sát toàn cảnh vòng xoay 72 chỗ, lưu lượng vắt sữa thời gian thực, phát hiện bò bất an',
    installSpecs: {
      mountHeight: 'Cao 5.2m (Gắn vòm trần trung tâm mâm xoay)',
      tiltAngle: 'Chúc xuống 35° (Pitch -35°)',
      directionDesc: 'Hướng Nam 90° (Quét bao quát nửa vòng xoay Đông)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106°',
      coverageDim: 'Dài 26.0m × Rộng 16.0m (416 m²)',
      coverageStatus: 'Bao trọn 100% Nửa vòng mâm xoay phía Đông',
      floorRect: { x: 935, y: 35, width: 140, height: 295 },
      alertBadgePos: { x: 1015, y: 115 }
    },
    cowCount: {
      total: 36,
      subDetail: '36 con đang trong quá trình tiết sữa',
      density: '1 con / buồng xoay'
    },
    healthMetrics: {
      statusRate: '99.2% Đạt chuẩn',
      locomotionScore: 'N/A (Đang đứng vắt)',
      tempAvg: '38.5°C',
      rumination: 'Đều đặn 60 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 5.2m · Chúc -35° (Góc 90°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '26.0m × 16.0m (416 m²)',
      label3: 'Tốc độ mâm xoay',
      val3: '10.5 phút / vòng'
    },
    pos2d: { x: 920, y: 40, dirAngle: 90, fovArc: 95 }
  },
  {
    id: 'm-cam-5',
    code: 'CAM V-05',
    name: 'Lối Ra & Soi Dáng Đi AI (Pose Gait)',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 5 · Lối Ra Soi Dáng Đi',
    zone: 'Khu 5 · Hành Lang Lối Ra Soi Khung Xương Bước Đi & Hố Nhúng Móng',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.55:554/h264/ch1/main',
    functionDesc: 'Camera AI (Pose 18 Keypoints) soi dáng đi bước chân sau vắt sữa, phát hiện khập khiễng, đau móng',
    installSpecs: {
      mountHeight: 'Cao 3.5m (Gắn đầu hành lang lối ra)',
      tiltAngle: 'Chúc xuống 22° (Pitch -22°)',
      directionDesc: 'Hướng Đông 0° (Chiếu dọc hành lang bước ra)',
      lensFov: 'Ống kính 3.6mm · Góc mở ngang 92°',
      coverageDim: 'Dài 18.0m × Rộng 10.0m (180 m²)',
      coverageStatus: 'Bao trọn 100% Hành lang lối ra và Hố nhúng móng',
      floorRect: { x: 1100, y: 150, width: 535, height: 195 },
      alertBadgePos: { x: 1280, y: 285 }
    },
    cowCount: {
      total: 12,
      subDetail: 'Lưu lượng rời mâm: 1 con / 9 giây',
      density: 'Lối thoát 1 chiều'
    },
    healthMetrics: {
      statusRate: 'PHÁT HIỆN 1 BÒ ĐAU MÓNG (#8842)',
      locomotionScore: 'Điểm 3.8 / 5 [Chân sau phải]',
      isLocomotionAlert: true,
      tempAvg: '38.8°C',
      rumination: 'Đang di chuyển'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.5m · Chúc -22° (Hướng 0°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '18.0m × 10.0m (Hành lang lối ra)',
      label3: 'Mô hình AI',
      val3: 'Khảo Sát Dáng Đi 18 Khớp (30 FPS)'
    },
    pos2d: { x: 1115, y: 180, dirAngle: 0, fovArc: 85 }
  },
  {
    id: 'm-cam-6',
    code: 'CAM V-06',
    name: 'Khu Ô Cách Ly Thú Y & Chăm Sóc Móng T-02',
    barnType: 'milking',
    barnNumber: '01',
    segment: 'Khu 6 · Ô Khám Thú Y T-02',
    zone: 'Khu 6 · Khu Vực Cách Ly Khám Thú Y & Kiểm Tra Móng Cá Thể',
    streamUrl: '/media/cbvd5_milking_barn.mp4',
    aiStreamUrl: '/media/real_model_cbvd700_ai.mp4',
    rtspUrl: 'rtsp://admin:th2025@192.168.10.56:554/h264/ch1/main',
    functionDesc: 'Camera AI giám sát khu vực khám bệnh xá T-02, hỗ trợ nhân viên kỹ thuật kiểm tra móng và phục hồi',
    installSpecs: {
      mountHeight: 'Cao 3.2m (Gắn vách chuồng cách ly T-02)',
      tiltAngle: 'Chúc xuống 25° (Pitch -25°)',
      directionDesc: 'Hướng Nam 90° (Soi bao quát ô bệnh xá T-02)',
      lensFov: 'Ống kính 2.8mm · Góc mở ngang 106°',
      coverageDim: 'Dài 16.0m × Rộng 12.0m (192 m²)',
      coverageStatus: 'Bao trọn 100% Khu vực khám thú y T-02',
      floorRect: { x: 1100, y: 22, width: 535, height: 120 },
      alertBadgePos: { x: 1220, y: 130 }
    },
    cowCount: {
      total: 2,
      subDetail: 'Bò #8842 đang chờ kỹ thuật viên kiểm tra móng',
      density: 'Ô khám chuyên sâu'
    },
    healthMetrics: {
      statusRate: 'Theo dõi điều trị',
      locomotionScore: 'Đang cách ly kiểm tra',
      tempAvg: '38.8°C',
      rumination: 'Nhai lại 45 nhịp/phút'
    },
    specificFeature: {
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 3.2m · Chúc -25° (Hướng 90°)',
      label2: 'Vùng bao phủ thực tế',
      val2: '16.0m × 12.0m (Ô khám T-02)',
      label3: 'Mục đích',
      val3: 'Giám sát điều trị móng'
    },
    pos2d: { x: 1420, y: 32, dirAngle: 90, fovArc: 85 }
  }
];

const CAMERAS_STORAGE_KEY = 'cow_cameras_v26_non_overlapping';
const BARN_NAMES_STORAGE_KEY = 'cow_barn_names_v2';

export const DEFAULT_BARN_NAMES: Record<string, string> = {
  'housing-01': 'Chuồng Nuôi Bò Sữa Cao Sản 01 (166m x 33.3m)',
  'housing-02': 'Chuồng Nuôi Bò Hậu Bị 02 (166m x 33.3m)',
  'housing-03': 'Chuồng Nuôi Bò Đang Vắt 03 (166m x 33.3m)',
  'housing-04': 'Chuồng Nuôi Bò Cạn Sữa 04 (166m x 33.3m)',
  'housing-05': 'Chuồng Nuôi Bò Cao Sản 05 (166m x 33.3m)',
  'housing-06': 'Chuồng Nuôi Bò Cao Sản 06 (166m x 33.3m)',
  'milking-01': 'Trung Tâm Vắt Sữa Mâm Xoay 72 Chỗ #01',
  'milking-02': 'Trung Tâm Vắt Sữa Mâm Xoay 72 Chỗ #02',
  'milking-03': 'Trạm Vắt Sữa Song Song Bò Cao Sản',
  'milking-04': 'Trạm Vắt Sữa Tự Động Bệnh Xá'
};

export const CAMERA_UPDATE_EVENT = 'cow_camera_store_updated';

export function getStoredCameras(): CameraDef[] {
  try {
    const raw = localStorage.getItem(CAMERAS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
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
  const code = nextNum < 10 ? `CAM 0${nextNum}` : `CAM ${nextNum}`;

  const x = 120 + ((nextNum * 95) % 1450);
  const y = 80 + ((nextNum * 55) % 200);

  const sampleVideos = [
    '/media/demo_4in1.mp4',
    '/media/demo_behavior.mp4',
    '/media/demo_box.mp4',
    '/media/demo_depth.mp4',
    '/media/demo_eartag.mp4',
    '/media/real_model_cbvd100_ai.mp4',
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
    segment: `Khoang mở rộng #${nextNum}`,
    zone: cam.zone || `Khu vực phân ban ${code}`,
    streamUrl,
    rtspUrl: cam.rtspUrl,
    functionDesc: cam.aiFunction,
    installSpecs: {
      mountHeight: 'Cao 4.0m (Gắn cột khung thép)',
      tiltAngle: 'Chúc xuống 20° (Pitch -20°)',
      directionDesc: 'Hướng Đông 0° (Dọc khu vực)',
      lensFov: 'Ống kính 4.0mm · Góc mở ngang 88°',
      coverageDim: 'Dài 40.0m × Rộng 8.0m (320 m²)',
      coverageStatus: 'Bao trọn 100% phân khu mở rộng',
      floorRect: { x: Math.max(22, x - 20), y: Math.max(20, y - 40), width: 350, height: 80 }
    },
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
      label1: 'Độ cao & Góc chúc',
      val1: 'H = 4.0m · Chúc -20°',
      label2: 'Chức năng AI',
      val2: cam.aiFunction,
      label3: 'Trạng thái',
      val3: 'Đang kết nối trực tuyến'
    },
    pos2d: {
      x,
      y,
      dirAngle: 0,
      fovArc: 80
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
