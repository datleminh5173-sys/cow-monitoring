export type CowConditionType = 'mastitis' | 'lameness' | 'fever' | 'estrus' | 'lying_too_long' | 'healthy';
export type CowAlertSeverity = 'critical' | 'warning' | 'normal';

export interface DetectedCow {
  id: string; // e.g. 'VN-8842'
  rfidTag: string; // e.g. '982 000361284201'
  camId: string;
  severity: CowAlertSeverity;
  conditionType: CowConditionType;
  conditionTitle: string; // e.g. 'Què Chân Sau (Khập Khiễng)' hoặc 'Căng Vú (Viêm Vú Cấp)'
  conditionDetail: string; // e.g. 'Sprecher Score 3.8/5 · Gù lưng khi bước · Áp xe móng sau phải'
  affectedBodyPart: 'hind_claw' | 'udder' | 'head_back' | 'flank' | 'general';
  affectedPartLabel: string; // e.g. 'Móng sau phải' | 'Bầu vú góc sau trái' | 'Sống lưng & trán'
  bodyTemp: number; // e.g. 38.6 | 39.8 | 39.9
  locomotionScore: number; // 1.0 - 5.0
  ruminationMin: number; // phút/ngày (chuẩn 450 - 520)
  lactationDay: number; // ngày tiết sữa
  dailyMilkKg: number; // sản lượng sữa
  weightKg: number; // cân nặng
  cropVideoUrl: string; // video zoom bám cá thể
  boxCoords: {
    // Tọa độ bounding box tương đối trên màn hình camera gốc (%)
    x: number;
    y: number;
    w: number;
    h: number;
  };
  reticleCoords: {
    // Tọa độ chỉ điểm radar trên màn hình zoom cận cảnh (%)
    x: number;
    y: number;
    label: string;
  };
  suggestedAction: string;
}

export const CAMERA_COW_DETECTIONS: Record<string, DetectedCow[]> = {
  // CAM 05: Lối cào phân Bắc Khoang A (Soi dáng đi bê tông)
  'h-cam-05': [
    {
      id: 'VN-8842',
      rfidTag: '982 000361284201',
      camId: 'h-cam-05',
      severity: 'critical',
      conditionType: 'lameness',
      conditionTitle: 'Què Chân Sau (Khập Khiễng)',
      conditionDetail: 'Sprecher Score 3.8/5 · Gù lưng khi sải bước · Khớp móng sau phải sưng đỏ, nhấc chân né tải trọng.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Khớp móng sau bên phải (Chấn thương kẽ móng)',
      bodyTemp: 38.8,
      locomotionScore: 3.8,
      ruminationMin: 320,
      lactationDay: 138,
      dailyMilkKg: 28.4,
      weightKg: 642,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 38, y: 32, w: 24, h: 48 },
      reticleCoords: { x: 50, y: 50, label: 'PHÂN TÍCH KHUNG XƯƠNG DÁNG ĐI (SPRECHER 3.8)' },
      suggestedAction: 'Điều động thợ gọt móng KVK dán guốc gỗ nâng gót & băng sát trùng Oxytetracycline.'
    },
    {
      id: 'VN-2311',
      rfidTag: '982 000361231108',
      camId: 'h-cam-05',
      severity: 'warning',
      conditionType: 'fever',
      conditionTitle: 'Nghi Sốt Cao (Stress Nhiệt)',
      conditionDetail: 'Thân nhiệt 39.9°C (Ngưỡng sốt) · Đứng bần thần ở lối cào phân, không chịu tiến vào máng ăn TMR.',
      affectedBodyPart: 'head_back',
      affectedPartLabel: 'Vùng trán & Sống lưng (Nhiệt độ tỏa cao)',
      bodyTemp: 39.9,
      locomotionScore: 2.1,
      ruminationMin: 280,
      lactationDay: 92,
      dailyMilkKg: 31.0,
      weightKg: 615,
      cropVideoUrl: '/media/demo_depth.mp4',
      boxCoords: { x: 70, y: 28, w: 22, h: 46 },
      reticleCoords: { x: 50, y: 50, label: 'QUÉT NHIỆT ĐỘNG HỌC: 39.9°C (NGƯỠNG SỐT)' },
      suggestedAction: 'Bác sĩ Thú y đo thân nhiệt trực tràng và tiêm hạ sốt Ketoprofen 10%.'
    },
    {
      id: 'VN-1092',
      rfidTag: '982 000361092404',
      camId: 'h-cam-05',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Thể Trạng Tốt · Đi Lại Bình Thường',
      conditionDetail: 'Sprecher Score 1.0/5 · Lưng phẳng khi đứng và đi · Sải bước đều, chịu lực đồng đều 4 móng.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân (Cân đối)',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 495,
      lactationDay: 165,
      dailyMilkKg: 38.2,
      weightKg: 660,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 12, y: 36, w: 20, h: 44 },
      reticleCoords: { x: 50, y: 50, label: 'KHỎE MẠNH (SPRECHER 1.0)' },
      suggestedAction: 'Duy trì khẩu phần ăn TMR tiêu chuẩn.'
    },
    {
      id: 'VN-3410',
      rfidTag: '982 000361341012',
      camId: 'h-cam-05',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Thể Trạng Bình Thường · Vào Ăn',
      conditionDetail: 'Tốc độ di chuyển 1.2m/s hướng về máng cỏ TMR. Không có dấu hiệu chấn thương cơ xương khớp.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.4,
      locomotionScore: 1.1,
      ruminationMin: 470,
      lactationDay: 210,
      dailyMilkKg: 34.6,
      weightKg: 630,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 82, y: 40, w: 16, h: 38 },
      reticleCoords: { x: 50, y: 50, label: 'KHỎE MẠNH' },
      suggestedAction: 'Duy trì theo dõi tự động.'
    }
  ],

  // CAM 01: Dãy ô nằm đệm cát Bắc Khoang A
  'h-cam-01': [
    {
      id: 'VN-7612',
      rfidTag: '982 000361761203',
      camId: 'h-cam-01',
      severity: 'critical',
      conditionType: 'mastitis',
      conditionTitle: 'Căng Vú (Viêm Vú Tiềm Ẩn)',
      conditionDetail: 'Bầu vú góc sau trái sưng căng bất thường · Nằm nghiêng người né tì đè · Tế bào soma SCC dự đoán > 650.000 cells/ml.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú góc sau bên trái (Sưng phù, nhiệt độ 39.8°C)',
      bodyTemp: 39.8,
      locomotionScore: 1.3,
      ruminationMin: 340,
      lactationDay: 75,
      dailyMilkKg: 36.5,
      weightKg: 655,
      cropVideoUrl: '/media/demo_box.mp4',
      boxCoords: { x: 42, y: 30, w: 26, h: 50 },
      reticleCoords: { x: 50, y: 50, label: 'TẦM SOÁT THỂ TRẠNG BẦU VÚ (SCC > 650K)' },
      suggestedAction: 'Vắt cạn sữa đầu kiểm tra CMT, chườm ấm bạc hà và khóa giác hút stall vắt tự động.'
    },
    {
      id: 'VN-4105',
      rfidTag: '982 000361410515',
      camId: 'h-cam-01',
      severity: 'warning',
      conditionType: 'lying_too_long',
      conditionTitle: 'Nằm Quá Lâu (6.2 Giờ Liên Tục)',
      conditionDetail: 'Cá thể không đứng dậy ăn cỏ khi robot OptiDuo tuần tra qua. Giảm nhai lại 40% so với trung bình.',
      affectedBodyPart: 'flank',
      affectedPartLabel: 'Vùng hông sườn (Ít cựa quậy)',
      bodyTemp: 38.9,
      locomotionScore: 1.9,
      ruminationMin: 310,
      lactationDay: 180,
      dailyMilkKg: 29.0,
      weightKg: 620,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 18, y: 34, w: 24, h: 46 },
      reticleCoords: { x: 52, y: 55, label: 'NẰM QUÁ LÂU: 6.2H KHÔNG ĐỨNG' },
      suggestedAction: 'Công nhân phụ trách chuồng kích thích bò đứng dậy và kiểm tra chướng hơi dạ cỏ.'
    },
    {
      id: 'VN-5520',
      rfidTag: '982 000361552019',
      camId: 'h-cam-01',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Đang Nhai Lại Tốt Trên Đệm Cát',
      conditionDetail: 'Tần số nhai lại 64 nhịp/phút · Tư thế nằm thoải mái duỗi chân trên lớp cát khô ráo 15cm.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.4,
      locomotionScore: 1.0,
      ruminationMin: 510,
      lactationDay: 110,
      dailyMilkKg: 42.0,
      weightKg: 675,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 74, y: 28, w: 20, h: 42 },
      reticleCoords: { x: 50, y: 50, label: 'NHAI LẠI TỐT (64 NHỊP/P)' },
      suggestedAction: 'Duy trì điều kiện đệm cát tiêu chuẩn.'
    }
  ],

  // CAM 07: Lối cào phân Bắc Khoang C (Mốc 83 - 126m)
  'h-cam-07': [
    {
      id: 'VN-2419',
      rfidTag: '982 000361241907',
      camId: 'h-cam-07',
      severity: 'warning',
      conditionType: 'estrus',
      conditionTitle: 'Động Dục Cao Độ (Nhảy Đè)',
      conditionDetail: 'Nhảy đè 4 lần trong 30 phút · Mức độ vận động tăng +180% · Kêu rống và dịch nhờn âm hộ trong suốt.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Vùng khung chậu & Vận động',
      bodyTemp: 39.2,
      locomotionScore: 1.4,
      ruminationMin: 350,
      lactationDay: 68,
      dailyMilkKg: 35.8,
      weightKg: 610,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 35, y: 26, w: 25, h: 52 },
      reticleCoords: { x: 50, y: 50, label: 'THEO DÕI HÀNH VI VẬN ĐỘNG (+180%)' },
      suggestedAction: 'Thông báo kỹ thuật viên thụ tinh nhân tạo chuẩn bị tinh cọng rạ Holstein trong 8 - 12 giờ.'
    },
    {
      id: 'VN-1582',
      rfidTag: '982 000361158209',
      camId: 'h-cam-07',
      severity: 'warning',
      conditionType: 'lameness',
      conditionTitle: 'Nghi Què Nhẹ (Sprecher 2.4)',
      conditionDetail: 'Chân sau bên trái hơi nhấc giật khi dẫm qua gờ rãnh cào phân. Điểm Sprecher 2.4/5 cần theo dõi.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Móng sau trái',
      bodyTemp: 38.7,
      locomotionScore: 2.4,
      ruminationMin: 410,
      lactationDay: 195,
      dailyMilkKg: 32.1,
      weightKg: 635,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 68, y: 32, w: 22, h: 48 },
      reticleCoords: { x: 55, y: 80, label: 'NGHI QUÈ CHÂN SAU TRÁI' },
      suggestedAction: 'Theo dõi thêm 24h, nếu không cải thiện đưa qua hố nhúng móng CuSO4.'
    },
    {
      id: 'VN-8012',
      rfidTag: '982 000361801201',
      camId: 'h-cam-07',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Khỏe Mạnh · Uống Nước Máng Crossover',
      conditionDetail: 'Uống nước lưu lượng tốt tại Crossover 2, không có biểu hiện bất thường.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 480,
      lactationDay: 140,
      dailyMilkKg: 37.0,
      weightKg: 650,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 10, y: 38, w: 18, h: 40 },
      reticleCoords: { x: 50, y: 50, label: 'UỐNG NƯỚC BÌNH THƯỜNG' },
      suggestedAction: 'Duy trì giám sát tự động.'
    }
  ],

  // CAM 09: Lối cào phân Nam Khoang A
  'h-cam-09': [
    {
      id: 'VN-0842',
      rfidTag: '982 000361084205',
      camId: 'h-cam-09',
      severity: 'critical',
      conditionType: 'lameness',
      conditionTitle: 'Viêm Kẽ Móng Nặng (Sprecher 4.0)',
      conditionDetail: 'Chân sau phải hầu như không dám chịu lực · Khó khăn lớn khi đứng lên và bước đi · Móng sưng tấy mủ.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Móng sau bên phải (Viêm kẽ móng hoại tử)',
      bodyTemp: 39.3,
      locomotionScore: 4.0,
      ruminationMin: 260,
      lactationDay: 155,
      dailyMilkKg: 24.5,
      weightKg: 625,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 45, y: 28, w: 26, h: 50 },
      reticleCoords: { x: 50, y: 50, label: 'PHÂN TÍCH KHUNG XƯƠNG DÁNG ĐI (SPRECHER 4.0)' },
      suggestedAction: 'Điều hướng tự động sang ô bệnh xá T-02 để bác sĩ thú y phẫu thuật móng.'
    },
    {
      id: 'VN-1029',
      rfidTag: '982 000361102908',
      camId: 'h-cam-09',
      severity: 'warning',
      conditionType: 'fever',
      conditionTitle: 'Thân Nhiệt Tăng Cao 39.7°C (Thở Dốc)',
      conditionDetail: 'Nhịp thở 78 lần/phút · Chảy nước mũi trong, đầu gục thấp khi đi lại.',
      affectedBodyPart: 'head_back',
      affectedPartLabel: 'Đầu & Phổi (Nghi chớm viêm phế quản)',
      bodyTemp: 39.7,
      locomotionScore: 1.8,
      ruminationMin: 300,
      lactationDay: 85,
      dailyMilkKg: 30.2,
      weightKg: 600,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 20, y: 32, w: 22, h: 44 },
      reticleCoords: { x: 40, y: 30, label: 'NHỊP THỞ NHANH (78 LẦN/P)' },
      suggestedAction: 'Kiểm tra nghe tim phổi và tiêm kháng sinh phổ rộng Amoxicillin.'
    },
    {
      id: 'VN-9104',
      rfidTag: '982 000361910403',
      camId: 'h-cam-09',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Khỏe Mạnh · Hoạt Động Tốt',
      conditionDetail: 'Đi lại linh hoạt, phản xạ nhanh với cánh cào phân tự động.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 505,
      lactationDay: 130,
      dailyMilkKg: 39.4,
      weightKg: 670,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 75, y: 35, w: 18, h: 42 },
      reticleCoords: { x: 50, y: 50, label: 'KHỎE MẠNH' },
      suggestedAction: 'Duy trì theo dõi tự động.'
    }
  ],

  // CAM 13: Dãy ô nằm đệm cát Nam Khoang A
  'h-cam-13': [
    {
      id: 'VN-0517',
      rfidTag: '982 000361051702',
      camId: 'h-cam-13',
      severity: 'critical',
      conditionType: 'mastitis',
      conditionTitle: 'Căng Cứng Bầu Vú Phải',
      conditionDetail: 'Bầu vú góc trước phải sưng to căng bóng · Sữa rỉ nhỏ giọt khi chưa đến giờ vắt · Bò liên tục đá chân tránh đụng vú.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú trước bên phải',
      bodyTemp: 39.7,
      locomotionScore: 1.6,
      ruminationMin: 315,
      lactationDay: 48,
      dailyMilkKg: 33.2,
      weightKg: 640,
      cropVideoUrl: '/media/demo_box.mp4',
      boxCoords: { x: 40, y: 30, w: 24, h: 48 },
      reticleCoords: { x: 50, y: 50, label: 'TẦM SOÁT THỂ TRẠNG BẦU VÚ' },
      suggestedAction: 'Cách ly sữa bồn 15.000L, bơm kháng sinh nội vú Cloxacillin.'
    },
    {
      id: 'VN-3391',
      rfidTag: '982 000361339106',
      camId: 'h-cam-13',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Khỏe Mạnh · Nằm Nghỉ Ngơi',
      conditionDetail: 'Thân nhiệt 38.4°C · Nhai lại ổn định 62 nhịp/phút.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.4,
      locomotionScore: 1.0,
      ruminationMin: 490,
      lactationDay: 170,
      dailyMilkKg: 36.0,
      weightKg: 650,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 72, y: 32, w: 20, h: 44 },
      reticleCoords: { x: 50, y: 50, label: 'KHỎE MẠNH' },
      suggestedAction: 'Duy trì chăm sóc bình thường.'
    }
  ],

  // =========================================================================
  // CAMERA NHÀ VẮT SỮA MÂM XOAY ROTARY 72 CHỖ (MILKING PARLOR)
  // =========================================================================
  'm-cam-1': [
    {
      id: 'VN-4105',
      rfidTag: '982 000361410515',
      camId: 'm-cam-1',
      severity: 'warning',
      conditionType: 'fever',
      conditionTitle: 'Chần Chừ Cửa Vào Mâm · Nghi Sốt 39.6°C',
      conditionDetail: 'Thở dốc nhẹ ở cổng dẫn hướng RFID · Nhịp tim tăng · Không chủ động bước lên buồng vắt xoay.',
      affectedBodyPart: 'head_back',
      affectedPartLabel: 'Vùng trán & Sống lưng (Stress nhiệt)',
      bodyTemp: 39.6,
      locomotionScore: 1.8,
      ruminationMin: 310,
      lactationDay: 82,
      dailyMilkKg: 29.5,
      weightKg: 620,
      cropVideoUrl: '/media/demo_depth.mp4',
      boxCoords: { x: 45, y: 30, w: 24, h: 48 },
      reticleCoords: { x: 50, y: 50, label: 'QUÉT NHIỆT CỬA VÀO: 39.6°C' },
      suggestedAction: 'Nhân viên trực cổng dồn bò kiểm tra thân nhiệt và dẫn bò vào ô nghỉ mát.'
    },
    {
      id: 'VN-1092',
      rfidTag: '982 000361092404',
      camId: 'm-cam-1',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Vào Mâm Xoay Trơn Tru',
      conditionDetail: 'Nhận diện RFID thành công trong 0.8s · Bước lên vị trí buồng #14 nhịp nhàng.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 490,
      lactationDay: 160,
      dailyMilkKg: 38.0,
      weightKg: 660,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 20, y: 35, w: 20, h: 42 },
      reticleCoords: { x: 50, y: 50, label: 'BÌNH THƯỜNG' },
      suggestedAction: 'Quy trình vắt sữa tự động bình thường.'
    }
  ],

  'm-cam-2': [
    {
      id: 'VN-7612',
      rfidTag: '982 000361761203',
      camId: 'm-cam-2',
      severity: 'critical',
      conditionType: 'mastitis',
      conditionTitle: 'Căng Sưng Bầu Vú Sau Trái (SCC > 850.000)',
      conditionDetail: 'Bầu vú góc sau trái sưng đỏ bóng · Dòng sữa đầu vón cục · Cảm biến độ dẫn điện sữa tăng đột biến +45%.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú góc sau trái (Viêm vú cấp lâm sàng)',
      bodyTemp: 39.9,
      locomotionScore: 1.5,
      ruminationMin: 290,
      lactationDay: 74,
      dailyMilkKg: 22.0,
      weightKg: 648,
      cropVideoUrl: '/media/demo_box.mp4',
      boxCoords: { x: 42, y: 32, w: 26, h: 50 },
      reticleCoords: { x: 50, y: 50, label: 'CẢNH BÁO VIÊM VÚ CẤP (SCC > 850K)' },
      suggestedAction: 'Khóa đường sữa bồn tổng, chuyển sữa vào can riêng và bơm thuốc nội vú.'
    },
    {
      id: 'VN-3391',
      rfidTag: '982 000361339106',
      camId: 'm-cam-2',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Vắt Sữa Ổn Định · Buồng #28',
      conditionDetail: 'Lưu lượng sữa 3.4 Lít/phút · Núm vú đàn hồi tốt, màu sắc hồng hào tự nhiên.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú 4 góc cân đối',
      bodyTemp: 38.4,
      locomotionScore: 1.0,
      ruminationMin: 485,
      lactationDay: 110,
      dailyMilkKg: 41.2,
      weightKg: 655,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 70, y: 30, w: 22, h: 46 },
      reticleCoords: { x: 50, y: 50, label: 'LƯU LƯỢNG 3.4L/P' },
      suggestedAction: 'Duy trì vắt sữa tự động.'
    }
  ],

  'm-cam-3': [
    {
      id: 'VN-0517',
      rfidTag: '982 000361051702',
      camId: 'm-cam-3',
      severity: 'critical',
      conditionType: 'mastitis',
      conditionTitle: 'Tuột Cốc Hút Tự Động (Kick-Off) · Sữa Rỉ',
      conditionDetail: 'Bò đá chân làm rơi giác hút núm vú trước phải lúc 3.2 phút · Cần gắn lại giác hút và khử trùng núm vú.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Núm vú trước phải (Tuột giác hút)',
      bodyTemp: 38.9,
      locomotionScore: 1.4,
      ruminationMin: 360,
      lactationDay: 52,
      dailyMilkKg: 31.5,
      weightKg: 638,
      cropVideoUrl: '/media/demo_box.mp4',
      boxCoords: { x: 38, y: 30, w: 25, h: 50 },
      reticleCoords: { x: 50, y: 50, label: 'TUỘT CỐC HÚT VẮT DỞ' },
      suggestedAction: 'Bấm nút gắn lại cốc hút tự động tại hố nhân công mâm xoay.'
    },
    {
      id: 'VN-8012',
      rfidTag: '982 000361801201',
      camId: 'm-cam-3',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Vắt Cạn Sữa Chuẩn · Hoàn Tất Ca',
      conditionDetail: 'Tự động ngắt giác hút chân không khi dòng sữa < 0.2L/phút · Phun sát trùng Iodine 1%.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú đã xịt sát trùng',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 500,
      lactationDay: 135,
      dailyMilkKg: 37.8,
      weightKg: 650,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 75, y: 32, w: 20, h: 44 },
      reticleCoords: { x: 50, y: 50, label: 'VẮT CẠN SỮA ĐẠT CHUẨN' },
      suggestedAction: 'Bò chuẩn bị bước ra lối thoát 1 chiều.'
    }
  ],

  'm-cam-4': [
    {
      id: 'VN-1845',
      rfidTag: '982 000361184508',
      camId: 'm-cam-4',
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Tiết Sữa Cao Sản · Mâm Buồng #32',
      conditionDetail: 'Lưu lượng sữa 3.9 Lít/phút · Đồng hồ đo Milk Meter ghi nhận 24.5L sau 6 phút quay mâm xoay.',
      affectedBodyPart: 'udder',
      affectedPartLabel: 'Bầu vú tiết sữa liên tục',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 490,
      lactationDay: 95,
      dailyMilkKg: 44.5,
      weightKg: 670,
      cropVideoUrl: '/media/demo_tracking.mp4',
      boxCoords: { x: 45, y: 28, w: 25, h: 52 },
      reticleCoords: { x: 50, y: 50, label: 'CAO SẢN: 3.9L/PHÚT' },
      suggestedAction: 'Tiếp tục theo dõi chu kỳ vắt mâm xoay.'
    },
    {
      id: 'VN-4921',
      rfidTag: '982 000361492103',
      camId: 'm-cam-4',
      severity: 'warning',
      conditionType: 'fever',
      conditionTitle: 'Bồn Chồn Mâm Xoay · Nhịp Thở Tăng',
      conditionDetail: 'Bò dịch chuyển chân sau liên tục tại buồng #41 · Cảm biến áp lực giác hút kích hoạt bù chân không tự động.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Chân sau bất an',
      bodyTemp: 39.1,
      locomotionScore: 1.5,
      ruminationMin: 410,
      lactationDay: 140,
      dailyMilkKg: 33.2,
      weightKg: 625,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 72, y: 30, w: 22, h: 48 },
      reticleCoords: { x: 50, y: 50, label: 'BẤT AN · BÙ ÁP CHÂN KHÔNG' },
      suggestedAction: 'Kỹ thuật viên tại hố nhân công kiểm tra áp suất giác hút buồng #41.'
    }
  ],

  'm-cam-5': [
    {
      id: 'VN-8842',
      rfidTag: '982 000361284201',
      camId: 'm-cam-5',
      severity: 'critical',
      conditionType: 'lameness',
      conditionTitle: 'Què Chân Sau (Sprecher 3.8) · Tách Đàn Tự Động',
      conditionDetail: 'Khập khiễng rõ rệt khi bước xuống mâm xoay · AI nhận diện khớp RFID mở cổng phân loại sang ngả Bệnh xá T-02.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Khớp móng sau bên phải (Chấn thương kẽ móng)',
      bodyTemp: 38.8,
      locomotionScore: 3.8,
      ruminationMin: 320,
      lactationDay: 138,
      dailyMilkKg: 28.4,
      weightKg: 642,
      cropVideoUrl: '/media/demo_pose.mp4',
      boxCoords: { x: 40, y: 30, w: 25, h: 50 },
      reticleCoords: { x: 50, y: 50, label: 'TỰ ĐỘNG GẠT TÁCH SANG BỆNH XÁ T-02' },
      suggestedAction: 'Điều động thợ gọt móng KVK nhận bò tại ô đệm bệnh xá T-02.'
    },
    {
      id: 'VN-2419',
      rfidTag: '982 000361241907',
      camId: 'm-cam-5',
      severity: 'warning',
      conditionType: 'estrus',
      conditionTitle: 'Động Dục Sau Vắt · Tách Phối Giống',
      conditionDetail: 'Vận động tăng cao +180% · Hệ thống tự động gạt sang ngả Phối giống nhân tạo.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Khung chậu & Âm hộ',
      bodyTemp: 39.2,
      locomotionScore: 1.4,
      ruminationMin: 350,
      lactationDay: 68,
      dailyMilkKg: 35.8,
      weightKg: 610,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 72, y: 28, w: 22, h: 48 },
      reticleCoords: { x: 50, y: 50, label: 'TỰ ĐỘNG GẠT SANG Ô PHỐI GIỐNG' },
      suggestedAction: 'Kỹ thuật viên gieo tinh nhân tạo nhận bò trong 4-8 giờ tới.'
    }
  ],

  'm-cam-6': [
    {
      id: 'VN-0001',
      rfidTag: '982 000361000199',
      camId: 'm-cam-6',
      severity: 'warning',
      conditionType: 'lameness',
      conditionTitle: 'Bò #8842 · Cách Ly Điều Trị Móng T-02',
      conditionDetail: 'Bò đang được theo dõi sau gọt móng chân sau trái. Tốc độ hồi phục tốt, cần thay băng gạc vào ca sáng mai.',
      affectedBodyPart: 'hind_claw',
      affectedPartLabel: 'Móng sau trái',
      bodyTemp: 38.6,
      locomotionScore: 2.5,
      ruminationMin: 460,
      lactationDay: 95,
      dailyMilkKg: 28.5,
      weightKg: 620,
      cropVideoUrl: '/media/demo_depth.mp4',
      boxCoords: { x: 45, y: 35, w: 28, h: 46 },
      reticleCoords: { x: 50, y: 50, label: 'THEO DÕI HỒI PHỤC MÓNG T-02' },
      suggestedAction: 'Bác sĩ thú y kiểm tra lại băng gạc và theo dõi dáng đi trước khi cho nhập đàn.'
    }
  ]
};

// Fallback generator for any camera that doesn't have custom static detections
export function getCowsForCamera(camId: string, camCode: string = 'CAM'): DetectedCow[] {
  if (CAMERA_COW_DETECTIONS[camId]) {
    return CAMERA_COW_DETECTIONS[camId];
  }

  // Generate realistic smart detections for other cameras
  const camNum = parseInt(camId.replace(/[^0-9]/g, '')) || 1;
  const isOdd = camNum % 2 !== 0;

  return [
    {
      id: `VN-${4000 + camNum * 117}`,
      rfidTag: `982 000361${4000 + camNum * 117}`,
      camId,
      severity: isOdd ? 'warning' : 'normal',
      conditionType: isOdd ? 'lameness' : 'healthy',
      conditionTitle: isOdd ? 'Dáng Đi Bất Thường Nhẹ' : 'Thể Trạng Ổn Định',
      conditionDetail: isOdd 
        ? 'Điểm dáng đi 2.3/5 · Bước chân hơi lệch khi đi qua rãnh thoát nước.'
        : 'Thân nhiệt 38.4°C · Nhai lại 490 phút/ngày · Hoạt động tiêu chuẩn.',
      affectedBodyPart: isOdd ? 'hind_claw' : 'general',
      affectedPartLabel: isOdd ? 'Móng sau trái' : 'Toàn thân',
      bodyTemp: isOdd ? 38.8 : 38.4,
      locomotionScore: isOdd ? 2.3 : 1.0,
      ruminationMin: isOdd ? 410 : 495,
      lactationDay: 120 + camNum * 3,
      dailyMilkKg: 34.0,
      weightKg: 635,
      cropVideoUrl: isOdd ? '/media/demo_pose.mp4' : '/media/demo_behavior.mp4',
      boxCoords: { x: 35, y: 30, w: 25, h: 48 },
      reticleCoords: { x: 50, y: 60, label: isOdd ? 'THEO DÕI BƯỚC CHÂN' : 'KHỎE MẠNH' },
      suggestedAction: isOdd ? 'Theo dõi qua ca trực tiếp theo.' : 'Duy trì khẩu phần ăn TMR chuẩn.'
    },
    {
      id: `VN-${5000 + camNum * 83}`,
      rfidTag: `982 000361${5000 + camNum * 83}`,
      camId,
      severity: 'normal',
      conditionType: 'healthy',
      conditionTitle: 'Khỏe Mạnh · Hoạt Động Chuẩn',
      conditionDetail: 'Thân nhiệt 38.5°C · Tần số nhai lại 60 nhịp/phút · Không phát hiện bất thường.',
      affectedBodyPart: 'general',
      affectedPartLabel: 'Toàn thân',
      bodyTemp: 38.5,
      locomotionScore: 1.0,
      ruminationMin: 510,
      lactationDay: 95,
      dailyMilkKg: 39.5,
      weightKg: 660,
      cropVideoUrl: '/media/demo_behavior.mp4',
      boxCoords: { x: 68, y: 32, w: 22, h: 44 },
      reticleCoords: { x: 50, y: 50, label: 'CHỈ SỐ TỐI ƯU' },
      suggestedAction: 'Duy trì theo dõi tự động.'
    }
  ];
}
