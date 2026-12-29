// ============================================================================
// COW STORE & INDIVIDUAL PROFILE MANAGEMENT ENGINE
// Quản lý Hồ sơ cá thể từng con bò, Phân công công việc & Checkbox hoàn thành,
// Ghi chú công nhân & Tải ảnh đại diện riêng cho từng con bò
// ============================================================================

export interface CowTask {
  id: string;
  title: string;
  assignedWorker: string;
  shift: string;
  isCompleted: boolean;
  completedAt?: string;
  notes?: string;
}

export interface WorkerNote {
  id: string;
  timestamp: string;
  author: string;
  content: string;
}

export interface CowProfile {
  cowId: string;
  rfidTag: string;
  photoUrl: string;
  breed: string;
  barnLocation: string;
  barnId: string;
  lactation: number;
  daysInMilk: number;
  milkToday: number;
  milkNormal: number;
  healthStatus: 'critical' | 'warning' | 'healthy';
  diseaseName: string;
  severityText: string;
  detectedTime: string;
  detectedBy: string;
  symptoms: string;
  treatmentPlan: string;
  vetNotes: string;
  withholdingDays: number;
  tasks: CowTask[];
  workerNotes: WorkerNote[];
  history: Array<{
    date: string;
    issue: string;
    method: string;
    result: string;
    vet: string;
  }>;
}

export const DEFAULT_COW_PROFILES: CowProfile[] = [
  {
    cowId: 'VN-0002',
    rfidTag: '982-000002',
    photoUrl: '/media/demo_pose_cow.jpg',
    breed: 'Holstein Friesian (HF) Thuần Chủng Úc',
    barnLocation: 'Chuồng Nuôi 01 · Hành lang di chuyển',
    barnId: 'B142',
    lactation: 2,
    daysInMilk: 114,
    milkToday: 18.2,
    milkNormal: 32.5,
    healthStatus: 'critical',
    diseaseName: 'Viêm Kẽ Móng Kép (Digital Dermatitis M2) — Chân sau phải',
    severityText: 'Nguy cấp · Điểm Sprecher 2.8 / 5.0 (AI Realtime Phát Hiện)',
    detectedTime: 'Vừa phát hiện (Trực tiếp từ Tool Cam & YOLO26)',
    detectedBy: 'Camera AI CAM-05 (RTX 5060 Ti CUDA 13.0) + Gait Analysis',
    symptoms: 'Sống lưng cong gù khi di chuyển, chân sau phải chịu tải bất đối xứng, bước đi ngắn tránh tì lực. Phát hiện trực tiếp qua luồng camera thật.',
    treatmentPlan: 'Gọt tỉa phẳng móng, rửa sạch dung dịch CuSO4 5%, bôi cồn sát trùng Oxytetracycline, dán guốc gỗ nâng cao 2.5cm.',
    vetNotes: 'Đã đưa vào hàng đợi khám ưu tiên. Cách ly tại rào khám kiểm tra móng.',
    withholdingDays: 3,
    tasks: [
      {
        id: 'TASK-0002-1',
        title: 'Gọt tỉa móng chân sau phải & dán guốc gỗ cân bằng 2.5cm',
        assignedWorker: 'KTV. Nguyễn Văn Hùng',
        shift: 'Ca sáng (08h - 11h)',
        isCompleted: false,
        notes: 'Chờ đưa vào giá gọt móng KVK Box'
      },
      {
        id: 'TASK-0002-2',
        title: 'Tắm móng dung dịch sát trùng CuSO4 5% tại hố ngâm',
        assignedWorker: 'Công nhân: Lê Văn Tuấn',
        shift: 'Ca sáng (08h - 11h)',
        isCompleted: false,
        notes: 'Chuẩn bị hố ngâm'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-0002-1',
        timestamp: '08:50 Hôm nay',
        author: 'AI Surveillance Master Engine',
        content: 'YOLO26 Pose ghi nhận sống lưng cong gù 152° khi bước qua rãnh thoát nước. Hệ số bất đối xứng bước chân đạt 0.72.'
      }
    ],
    history: [
      { date: 'Hôm nay', issue: 'Viêm kẽ móng cấp M2, Sprecher 2.8', method: 'AI Vision Realtime Tool Cam', result: 'Đang xử lý', vet: 'BS. Lê Minh Tuấn' }
    ]
  },
  {
    cowId: 'VN-0004',
    rfidTag: '982-000004',
    photoUrl: '/media/sample_4in1.jpg',
    breed: 'Holstein Friesian (HF) Thuần Chủng Mỹ',
    barnLocation: 'Chuồng Nuôi 01 · Dãy Ô Nằm Bắc',
    barnId: 'B142',
    lactation: 3,
    daysInMilk: 145,
    milkToday: 24.5,
    milkNormal: 31.0,
    healthStatus: 'warning',
    diseaseName: 'Khập Khiễng Nhẹ (Sprecher 2.0) — Chân sau trái',
    severityText: 'Nghi ngờ · Dáng đi lệch nhẹ khi đi lại',
    detectedTime: '08:48 Hôm nay',
    detectedBy: 'Camera AI CAM-01 / CAM-05 (YOLO26 Detect + Pose)',
    symptoms: 'Bước đi hơi ngập ngừng, nhấc chân sau trái nhanh hơn bình thường. Cần theo dõi tiếp qua ca chiều.',
    treatmentPlan: 'Vệ sinh sạch móng tại hố ngâm sát trùng, kiểm tra có dăm sạn kẹt kẽ móng.',
    vetNotes: 'Theo dõi sát trong 24h, nếu không cải thiện sẽ chuyển sang cũi gọt móng.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-0004-1',
        title: 'Vệ sinh & soi đèn kiểm tra kẽ móng chân sau trái',
        assignedWorker: 'KTV. Đặng Văn Long',
        shift: 'Ca chiều (13h - 15h)',
        isCompleted: false,
        notes: 'Kiểm tra dăm sỏi'
      }
    ],
    workerNotes: [],
    history: []
  },
  {
    cowId: 'VN-0001',
    rfidTag: '982-000001',
    photoUrl: '/media/demo_pose_cow.jpg',
    breed: 'Holstein Friesian (HF) Thuần Chủng New Zealand',
    barnLocation: 'Chuồng Nuôi 01 · Rào ăn Headlock',
    barnId: 'B142',
    lactation: 2,
    daysInMilk: 98,
    milkToday: 32.5,
    milkNormal: 32.5,
    healthStatus: 'healthy',
    diseaseName: 'Khỏe Mạnh — Dáng Đi Đạt Chuẩn (Sprecher 0.0)',
    severityText: 'Bình thường · Khung xương 18 khớp ổn định',
    detectedTime: '08:52 Hôm nay',
    detectedBy: 'Camera AI CAM-05 Live Stream',
    symptoms: 'Dáng đi thăng bằng, lưng phẳng (172°), nhịp bước đều đặn. Lượng ăn và nhai lại đạt chuẩn.',
    treatmentPlan: 'Duy trì chế độ dinh dưỡng TMR và tắm móng định kỳ.',
    vetNotes: 'Đạt chuẩn sản xuất sữa cao sản.',
    withholdingDays: 0,
    tasks: [],
    workerNotes: [],
    history: []
  },
  {
    cowId: 'VN-8842',
    rfidTag: '982-000412',
    photoUrl: '/media/demo_pose_cow.jpg',
    breed: 'Holstein Friesian (HF) Thuần Chủng Úc',
    barnLocation: 'Chuồng Nuôi 01 · Dãy Bê Tông 2',
    barnId: 'B142',
    lactation: 2,
    daysInMilk: 114,
    milkToday: 18.2,
    milkNormal: 32.5,
    healthStatus: 'critical',
    diseaseName: 'Viêm Kẽ Móng Kép (Digital Dermatitis M2) — Chân sau phải',
    severityText: 'Nguy cấp · Điểm Sprecher 3.8 / 5.0',
    detectedTime: '08:42:15 hôm nay',
    detectedBy: 'Camera AI CAM-05 (Lối đi cào phân) + Khám thú y',
    symptoms: 'Sống lưng cong gù 152°, chân sau phải chịu tải bất đối xứng, bước đi ngắn tránh tì lực. Sản lượng sữa giảm 44%.',
    treatmentPlan: 'Gọt tỉa phẳng móng, rửa sạch dung dịch CuSO4 5%, bôi cồn sát trùng Oxytetracycline, dán guốc gỗ nâng cao 2.5cm.',
    vetNotes: 'Cách ly tại rào khám. Khóa van hút sữa tự động tránh tồn dư kháng sinh trong bồn chung.',
    withholdingDays: 3,
    tasks: [
      {
        id: 'TASK-1',
        title: 'Gọt tỉa móng chân sau phải & dán guốc gỗ cân bằng 2.5cm',
        assignedWorker: 'KTV. Nguyễn Văn Hùng',
        shift: 'Ca sáng (08h - 11h)',
        isCompleted: true,
        completedAt: '09:15',
        notes: 'Đã dán guốc gỗ chân lành, bò đi lại êm hơn'
      },
      {
        id: 'TASK-2',
        title: 'Tắm móng dung dịch sát trùng CuSO4 5% tại hố ngâm',
        assignedWorker: 'Công nhân: Lê Văn Tuấn',
        shift: 'Ca sáng (08h - 11h)',
        isCompleted: true,
        completedAt: '09:40',
        notes: 'Hố ngâm đã thay dung dịch mới'
      },
      {
        id: 'TASK-3',
        title: 'Khóa van đường sữa bồn chung, chuyển bình vắt cách ly',
        assignedWorker: 'Tổ vắt: Trần Thị Lan',
        shift: 'Ca chiều (14h - 16h)',
        isCompleted: false,
        notes: 'Thời gian cách ly kháng sinh còn 3 ngày'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-1',
        timestamp: '09:45 28/10/2026',
        author: 'KTV. Nguyễn Văn Hùng',
        content: 'Đã hoàn thành gọt móng lúc 09:15. Tổn thương viêm móng M2 đã được cạo sạch hoại tử, dán guốc gỗ chân lành. Bò bước đi bớt tập tễnh rõ rệt.'
      },
      {
        id: 'NOTE-2',
        timestamp: '10:30 28/10/2026',
        author: 'Công nhân: Lê Văn Tuấn',
        content: 'Đã bổ sung đệm lót cát khô ráo tại ô nằm số 42 dãy 2 để chân bò không tiếp xúc ẩm ướt.'
      }
    ],
    history: [
      { date: '28/10/2026', issue: 'Viêm kẽ móng cấp M2, Sprecher 3.8', method: 'Camera AI tầm soát dáng đi', result: 'Đang điều trị', vet: 'BS. Lê Minh Tuấn' },
      { date: '22/10/2026', issue: 'Trầy xước nhẹ móng ngoài', method: 'Khám định kỳ tại rào', result: 'Đã xịt sát trùng', vet: 'KTV. Đặng Văn Long' },
      { date: '15/09/2026', issue: 'Kiểm tra sức khỏe đầu chu kỳ', method: 'Khám thú y tổng quát', result: 'Khỏe mạnh', vet: 'BS. Nguyễn Văn Hùng' }
    ]
  },
  {
    cowId: 'VN-7612',
    rfidTag: '982-000185',
    photoUrl: '/media/sample_4in1.jpg',
    breed: 'Holstein Friesian (HF) Thuần Chủng Mỹ',
    barnLocation: 'Chuồng Nuôi 02 · Dãy Bê Tông 1',
    barnId: 'B089',
    lactation: 3,
    daysInMilk: 185,
    milkToday: 21.0,
    milkNormal: 30.5,
    healthStatus: 'critical',
    diseaseName: 'Đau Móng Cấp 3.2 — Chân trước trái',
    severityText: 'Nguy cấp · Điểm Sprecher 3.2 / 5.0',
    detectedTime: '08:15:30 hôm nay',
    detectedBy: 'Camera AI CAM-02 + Cảm biến bước chân AfiAct',
    symptoms: 'Bò đi khập khiễng, nhấc chân trước trái khi đứng yên. Giảm thời gian nhai lại xuống 220 phút/ngày.',
    treatmentPlan: 'Gọt móng khử trùng, băng bó đệm mềm, bổ sung khoáng chất kẽm chelate qua khẩu phần TMR.',
    vetNotes: 'Cần theo dõi thêm 48h tại ô chăm sóc đặc biệt.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-7612-1',
        title: 'Băng bó đệm mềm chân trước trái & xịt sát trùng thảo dược',
        assignedWorker: 'KTV. Nguyễn Văn Hùng',
        shift: 'Ca chiều (13h - 15h)',
        isCompleted: false,
        notes: 'Chờ đưa vào cũi ép ca chiều'
      },
      {
        id: 'TASK-7612-2',
        title: 'Bổ sung khoáng kẽm hữu cơ chelate vào khẩu phần máng TMR',
        assignedWorker: 'Tổ dinh dưỡng: Phạm Văn Nam',
        shift: 'Ca sáng (07h - 09h)',
        isCompleted: true,
        completedAt: '08:20',
        notes: 'Đã trộn đều 100g khoáng vi lượng'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-7612-1',
        timestamp: '08:25 28/10/2026',
        author: 'Phạm Văn Nam',
        content: 'Bò ăn tương đối chậm, đã bổ sung thêm cám kích thích khẩu vị.'
      }
    ],
    history: [
      { date: '28/10/2026', issue: 'Đau móng chân trước trái cấp 3.2', method: 'Camera AI + AfiAct', result: 'Đang theo dõi', vet: 'BS. Lê Minh Tuấn' },
      { date: '10/08/2026', issue: 'Tiêm phòng vaccine lở mồm long móng', method: 'Lịch tiêm phòng trại', result: 'Đạt chuẩn', vet: 'BS. Nguyễn Văn Hùng' }
    ]
  },
  {
    cowId: 'VN-5521',
    rfidTag: '982-000723',
    photoUrl: '/media/sample_100.mp4.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Nuôi 03 · Cụm máng uống Bắc',
    barnId: 'B012',
    lactation: 1,
    daysInMilk: 64,
    milkToday: 23.5,
    milkNormal: 28.0,
    healthStatus: 'warning',
    diseaseName: 'Nghi Sốt Thân Nhiệt Cao (39.8°C)',
    severityText: 'Cảnh báo · Thân nhiệt vượt ngưỡng 39.5°C',
    detectedTime: '07:30:12 hôm nay',
    detectedBy: 'Camera Nhiệt Thermal CAM-X01',
    symptoms: 'Nhiệt độ hốc mắt đo được 39.8°C, nhịp thở nhanh 72 lần/phút, tần suất uống nước tăng cao bất thường.',
    treatmentPlan: 'Bật quạt thông gió công suất tối đa, xịt tắm mát ngắt quãng, tiêm thuốc hạ sốt Analgine.',
    vetNotes: 'Chưa có dấu hiệu nhiễm trùng phổi, nghi do sốt nhiệt THI môi trường.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-5521-1',
        title: 'Bật quạt thông gió và kiểm tra đầu béc phun sương ô nằm',
        assignedWorker: 'Công nhân: Lê Văn Tuấn',
        shift: 'Ca sáng (07h - 11h)',
        isCompleted: true,
        completedAt: '08:00',
        notes: 'Đã bật quạt cấp độ 3'
      },
      {
        id: 'TASK-5521-2',
        title: 'Tiêm hạ sốt Analgine 20ml & đo lại thân nhiệt sau 2 giờ',
        assignedWorker: 'BS. Lê Minh Tuấn',
        shift: 'Ca sáng (07h - 11h)',
        isCompleted: true,
        completedAt: '09:30',
        notes: 'Đo lại nhiệt độ hốc mắt đã giảm còn 38.7°C'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-5521-1',
        timestamp: '09:35 28/10/2026',
        author: 'BS. Lê Minh Tuấn',
        content: 'Bò đã hạ sốt xuống 38.7°C, nhịp thở đã chậm lại mức bình thường 42 lần/phút. Tiếp tục theo dõi ăn uống.'
      }
    ],
    history: [
      { date: '28/10/2026', issue: 'Thân nhiệt cao 39.8°C (Stress nhiệt)', method: 'Camera nhiệt Thermal', result: 'Đã hạ sốt', vet: 'BS. Lê Minh Tuấn' }
    ]
  },
  {
    cowId: 'VN-3398',
    rfidTag: '982-000889',
    photoUrl: '/media/real_cbvd_1.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Vắt Sữa · Mâm xoay Rotary 72',
    barnId: 'ROTARY',
    lactation: 2,
    daysInMilk: 140,
    milkToday: 15.0,
    milkNormal: 31.0,
    healthStatus: 'warning',
    diseaseName: 'Nghi Viêm Vú Bán Lâm Sàng (Mastitis) — Bầu sau trái',
    severityText: 'Cảnh báo · Độ dẫn điện sữa tăng +38%',
    detectedTime: '06:20:45 hôm nay',
    detectedBy: 'Cảm biến đồng hồ đo sữa AfiLab + Camera vắt sữa',
    symptoms: 'Độ dẫn điện của sữa tăng lên 6.8 mS/cm, sản lượng sữa ca sáng giảm 50%, bầu vú hơi sưng cứng nhẹ.',
    treatmentPlan: 'Lấy mẫu sữa xét nghiệm tế bào somatic (SCC), nhúng núm vú dung dịch Iod 1%, tiêm kháng sinh Ceftiofur.',
    vetNotes: 'Khóa cổng dẫn sữa tự động chuyển sang bình vắt riêng.',
    withholdingDays: 2,
    tasks: [
      {
        id: 'TASK-3398-1',
        title: 'Lấy mẫu sữa 4 núm test nhanh tế bào soma CMT (California Mastitis Test)',
        assignedWorker: 'Tổ vắt: Trần Thị Lan',
        shift: 'Ca sáng (06h - 08h)',
        isCompleted: true,
        completedAt: '06:45',
        notes: 'Dương tính núm sau trái'
      },
      {
        id: 'TASK-3398-2',
        title: 'Bơm tuýp kháng sinh Ceftiofur vào bầu vú sau khi vắt cạn',
        assignedWorker: 'BS. Lê Minh Tuấn',
        shift: 'Ca chiều (14h - 16h)',
        isCompleted: false,
        notes: 'Thực hiện sau ca vắt chiều'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-3398-1',
        timestamp: '07:00 28/10/2026',
        author: 'Trần Thị Lan',
        content: 'Đã nhúng núm vú bằng dung dịch sát trùng bọt Barrier Iod 2%. Sữa đã được vắt bỏ riêng vào xô chứa.'
      }
    ],
    history: [
      { date: '28/10/2026', issue: 'Nghi viêm vú bầu sau trái', method: 'Cảm biến AfiLab', result: 'Đang cách ly sữa', vet: 'BS. Lê Minh Tuấn' },
      { date: '12/06/2026', issue: 'Khám hậu sản sau sinh lứa 2', method: 'Khám thú y', result: 'Tốt', vet: 'BS. Nguyễn Văn Hùng' }
    ]
  },
  {
    cowId: 'VN-1029',
    rfidTag: '982-000311',
    photoUrl: '/media/sample_700.mp4.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Nuôi 04 · Lối Crossover 2',
    barnId: 'B058',
    lactation: 1,
    daysInMilk: 78,
    milkToday: 29.0,
    milkNormal: 29.5,
    healthStatus: 'healthy',
    diseaseName: 'Động Dục Chu Kỳ Đỉnh (Sức khỏe tốt)',
    severityText: 'Bình thường · Sức khỏe đạt chuẩn',
    detectedTime: '06:05:00 hôm nay',
    detectedBy: 'Camera AI CAM-08 + Vòng cổ đo nhai lại',
    symptoms: 'Hoạt động vận động tăng 280%, nhai lại giảm nhẹ, xuất hiện hành vi nhảy đè con khác. Thể trạng rất tốt.',
    treatmentPlan: 'Xếp lịch phối giống nhân tạo (AI) vào cửa sổ 14h chiều nay.',
    vetNotes: 'Sức khỏe tổng thể hoàn hảo, không có bệnh tật.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-1029-1',
        title: 'Lùa bò sang cũi ép rào phối giống lúc 14h00',
        assignedWorker: 'KTV. Đặng Văn Long',
        shift: 'Ca chiều (13h - 15h)',
        isCompleted: false,
        notes: 'Chuẩn bị tinh bò đực giống HF số hiệu US-3129'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-1029-1',
        timestamp: '06:30 28/10/2026',
        author: 'Đặng Văn Long',
        content: 'Bò có biểu hiện niêm mạc âm hộ hồng, dịch nhầy trong suốt chảy dài. Thời điểm phối giống lý tưởng nhất là 14h30 chiều nay.'
      }
    ],
    history: [
      { date: '28/10/2026', issue: 'Động dục chu kỳ rụng trứng', method: 'Camera AI + SCR Collar', result: 'Chờ phối giống', vet: 'KTV. Đặng Văn Long' }
    ]
  },
  {
    cowId: 'VN-0842',
    rfidTag: '982-000522',
    photoUrl: '/media/sample_750.mp4.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Nuôi 01 · Ô đệm cát Dãy 3',
    barnId: 'B142',
    lactation: 2,
    daysInMilk: 95,
    milkToday: 33.0,
    milkNormal: 33.0,
    healthStatus: 'healthy',
    diseaseName: 'Sức Khỏe Bình Thường — Không Phát Hiện Bệnh',
    severityText: 'Khỏe mạnh · Điểm Sprecher 1.0 (Chuẩn)',
    detectedTime: 'Kiểm tra gần nhất: 08:00 hôm nay',
    detectedBy: 'Camera AI toàn đàn',
    symptoms: 'Dáng đi thẳng, lưng phẳng 180°, ăn cỏ TMR và uống nước đều đặn. Không có triệu chứng bệnh.',
    treatmentPlan: 'Duy trì khẩu phần dinh dưỡng tiêu chuẩn và lịch tắm mát hàng ngày.',
    vetNotes: 'Thể trạng tốt, không có can thiệp y tế.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-0842-1',
        title: 'Kiểm tra vệ sinh ô nằm & rải vôi khử trùng định kỳ',
        assignedWorker: 'Công nhân: Lê Văn Tuấn',
        shift: 'Ca sáng (07h - 11h)',
        isCompleted: true,
        completedAt: '08:30',
        notes: 'Đã rải vôi bột khử ẩm'
      }
    ],
    workerNotes: [],
    history: [
      { date: '20/10/2026', issue: 'Khám định kỳ tháng 10', method: 'Khám thú y', result: 'Tốt', vet: 'BS. Lê Minh Tuấn' }
    ]
  },
  {
    cowId: 'VN-0193',
    rfidTag: '982-000674',
    photoUrl: '/media/sample_800.mp4.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Nuôi 02 · Ô đệm cát Dãy 1',
    barnId: 'B089',
    lactation: 1,
    daysInMilk: 50,
    milkToday: 27.5,
    milkNormal: 28.0,
    healthStatus: 'healthy',
    diseaseName: 'Sức Khỏe Bình Thường',
    severityText: 'Khỏe mạnh',
    detectedTime: 'Kiểm tra gần nhất: 07:30 hôm nay',
    detectedBy: 'Camera AI',
    symptoms: 'Không phát hiện bất thường.',
    treatmentPlan: 'Tiếp tục theo dõi thông thường.',
    vetNotes: 'Đang trong chu kỳ cho sữa ổn định.',
    withholdingDays: 0,
    tasks: [],
    workerNotes: [],
    history: [
      { date: '15/10/2026', issue: 'Khám tổng quát sau cai sữa con', method: 'Thú y', result: 'Ổn định', vet: 'BS. Lê Minh Tuấn' }
    ]
  },
  {
    cowId: 'VN-0517',
    rfidTag: '982-000912',
    photoUrl: '/media/pred_100_detect.jpg',
    breed: 'Holstein Friesian (HF)',
    barnLocation: 'Chuồng Nuôi 05 · Ô Bò Mới Đẻ',
    barnId: 'B201',
    lactation: 2,
    daysInMilk: 18,
    milkToday: 31.0,
    milkNormal: 31.5,
    healthStatus: 'healthy',
    diseaseName: 'Bò Mới Đẻ Hồi Phục Rất Tốt',
    severityText: 'Khỏe mạnh',
    detectedTime: 'Kiểm tra gần nhất: 06:45 hôm nay',
    detectedBy: 'Camera AI',
    symptoms: 'Dáng đi chuẩn, không sốt, ăn uống tích cực.',
    treatmentPlan: 'Bổ sung nước ấm điện giải và canxi hữu cơ.',
    vetNotes: 'Tử cung co hồi tốt.',
    withholdingDays: 0,
    tasks: [
      {
        id: 'TASK-0517-1',
        title: 'Truyền bổ sung dung dịch Canxi Borogluconate 500ml',
        assignedWorker: 'BS. Nguyễn Văn Hùng',
        shift: 'Ca sáng (07h - 09h)',
        isCompleted: true,
        completedAt: '07:45',
        notes: 'Đã truyền phòng bại liệt sau sinh'
      }
    ],
    workerNotes: [
      {
        id: 'NOTE-0517-1',
        timestamp: '07:50 28/10/2026',
        author: 'BS. Nguyễn Văn Hùng',
        content: 'Bò đứng vững, ăn khỏe, thân nhiệt 38.6°C bình thường.'
      }
    ],
    history: [
      { date: '10/10/2026', issue: 'Đỡ đẻ bê đực 42kg', method: 'Kíp đỡ đẻ', result: 'Mẹ tròn con vuông', vet: 'BS. Nguyễn Văn Hùng' }
    ]
  }
];

const COW_STORAGE_KEY = 'farm_cow_profiles_v2';

export function getStoredCowProfiles(): CowProfile[] {
  if (typeof window === 'undefined') return DEFAULT_COW_PROFILES;
  try {
    const raw = localStorage.getItem(COW_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(COW_STORAGE_KEY, JSON.stringify(DEFAULT_COW_PROFILES));
      return DEFAULT_COW_PROFILES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (e) {
    console.error('Error reading stored cow profiles:', e);
  }
  return DEFAULT_COW_PROFILES;
}

export function saveStoredCowProfiles(profiles: CowProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COW_STORAGE_KEY, JSON.stringify(profiles));
    window.dispatchEvent(new CustomEvent('farm_cows_updated', { detail: { profiles } }));
  } catch (e) {
    console.error('Error saving stored cow profiles:', e);
  }
}

export function addCowProfile(newCow: CowProfile): CowProfile[] {
  const current = getStoredCowProfiles();
  const updated = [newCow, ...current.filter(c => c.cowId !== newCow.cowId)];
  saveStoredCowProfiles(updated);
  return updated;
}

export function updateCowProfile(cowId: string, updates: Partial<CowProfile>): CowProfile[] {
  const current = getStoredCowProfiles();
  const updated = current.map(c => c.cowId === cowId ? { ...c, ...updates } : c);
  saveStoredCowProfiles(updated);
  return updated;
}

export function deleteCowProfile(cowId: string): CowProfile[] {
  const current = getStoredCowProfiles();
  const updated = current.filter(c => c.cowId !== cowId);
  saveStoredCowProfiles(updated);
  return updated;
}

// Tick / Untick công việc của công nhân
export function toggleCowTask(cowId: string, taskId: string): CowProfile[] {
  const current = getStoredCowProfiles();
  const now = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  
  const updated = current.map(c => {
    if (c.cowId === cowId) {
      const updatedTasks = c.tasks.map(t => {
        if (t.id === taskId) {
          const nextCompleted = !t.isCompleted;
          return {
            ...t,
            isCompleted: nextCompleted,
            completedAt: nextCompleted ? now : undefined
          };
        }
        return t;
      });
      return { ...c, tasks: updatedTasks };
    }
    return c;
  });

  saveStoredCowProfiles(updated);
  return updated;
}

// Thêm phân công công việc mới cho con bò
export function addCowTask(cowId: string, taskData: Omit<CowTask, 'id' | 'isCompleted'>): CowProfile[] {
  const current = getStoredCowProfiles();
  const newTask: CowTask = {
    ...taskData,
    id: `TASK-${Date.now().toString(36).toUpperCase()}`,
    isCompleted: false
  };

  const updated = current.map(c => {
    if (c.cowId === cowId) {
      return {
        ...c,
        tasks: [newTask, ...c.tasks]
      };
    }
    return c;
  });

  saveStoredCowProfiles(updated);
  return updated;
}

// Thêm ghi chú tiến độ của công nhân
export function addWorkerNote(cowId: string, noteData: { author: string; content: string }): CowProfile[] {
  const current = getStoredCowProfiles();
  const dateStr = new Date().toLocaleDateString('vi-VN');
  const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  
  const newNote: WorkerNote = {
    id: `NOTE-${Date.now().toString(36).toUpperCase()}`,
    timestamp: `${timeStr} ${dateStr}`,
    author: noteData.author.trim() || 'Công nhân trực ban',
    content: noteData.content.trim()
  };

  const updated = current.map(c => {
    if (c.cowId === cowId) {
      return {
        ...c,
        workerNotes: [newNote, ...(c.workerNotes || [])]
      };
    }
    return c;
  });

  saveStoredCowProfiles(updated);
  return updated;
}
