export interface BarnZone {
  id: string;
  name: string;
  shortLabel: string;
  icon?: string;
  barnType: 'housing' | 'milking';
  dimensions: string;
  realWorldDesc: string;
  realityCheck: string;
  equipment: string[];
  cameras: string;
  accentColor: string;
  glassBg: string;
  svgBadgePos: { x: number; y: number };
}

export const HOUSING_BARN_ZONES: BarnZone[] = [
  {
    id: 'tmr',
    name: 'TRỤC MÁNG ĂN TMR TRUNG TÂM',
    shortLabel: 'Trục Máng Cỏ TMR',
    icon: '',
    barnType: 'housing',
    dimensions: 'Rộng 5.1m × Dài 166.0m (Chính giữa chuồng)',
    realWorldDesc: 'Trục đường bê tông phẳng cho xe rải thức ăn hỗn hợp TMR (cỏ ủ chua, bã bia, cám vi lượng). Robot AGV OptiDuo tự động tuần tra vun dồn cỏ sát mép rào để bò luôn với tới ăn liên tục 24/7.',
    realityCheck: 'Thực tế 100%: Máng rộng 5.1m cho phép xe rải thức ăn TMR tự hành 12-16 khối di chuyển thuận tiện không chạm bò.',
    equipment: ['Robot AGV vun cỏ tự động', 'Mặt sàn bê tông mài phẳng Epoxy', 'Vạch tim phân làn'],
    cameras: 'CAM 05 - 10 & CAM 11 - 16 (Cự ly ~27m · 3 cặp đối đầu · Phủ 100% 4 khoang A/B/C/D)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 184.5 }
  },
  {
    id: 'headlock',
    name: 'RÀO TỰ KHÓA HEADLOCK 2 BÊN MÁNG ĂN',
    shortLabel: 'Rào Tự Khóa Headlock',
    icon: '',
    barnType: 'housing',
    dimensions: 'Dài 166.0m × 2 bên máng cỏ (300 vị trí khóa)',
    realWorldDesc: 'Rào thép mạ kẽm tự động khóa khi bò cúi đầu ăn cỏ. Thú y viên gạt cần khóa giữ bò đứng yên tại chỗ để tiêm vaccine, lấy mẫu máu, khám thai siêu âm hoặc thụ tinh nhân tạo mà không làm bò hoảng sợ.',
    realityCheck: 'Thực tế 100%: Cơ cấu đối trọng tự nhả khẩn cấp nếu bò quỵ ngã, chống ngạt thở.',
    equipment: ['Khung thép mạ kẽm nhúng nóng', 'Chốt khóa tự động Thụy Điển', 'Cần gạt mở khóa hàng loạt'],
    cameras: 'CAM 05 - 10 & CAM 11 - 16 (Cự ly ~27m · Quét dọc 2 hàng rào Bắc & Nam)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 159 }
  },
  {
    id: 'north_cubicles',
    name: 'DÃY Ô NẰM ĐỆM CÁT PHÍA BẮC (3 HÀNG)',
    shortLabel: 'Ô Nằm Đệm Cát Bắc',
    icon: '',
    barnType: 'housing',
    dimensions: 'Rộng 10.0m × Dài 166.0m (150 ô nằm)',
    realWorldDesc: 'Khu nghỉ ngơi của đàn bò Bắc. Mỗi ô có khung chữ U DeLaval ngăn cách, nền rải cát trắng dày 15-20cm chống nhiễm trùng bầu vú và êm móng. Bò cần nằm nghỉ 12-14 giờ/ngày để tăng 30% tuần hoàn máu qua bầu vú tạo sữa.',
    realityCheck: 'Thực tế 100%: 6 quạt trần công nghiệp HVLS sải cánh 7.3m thổi gió mát 2.5m/s dọc sống lưng bò.',
    equipment: ['150 Khung ô chữ U DeLaval', 'Đệm cát tự nhiên thay mới', '6 Quạt trần HVLS 7.3m', 'Thanh cản ngực composite'],
    cameras: 'CAM 01, 02, 03, 04 (Cao 4.5m · Chúc 22° · 2 cặp đối đầu 0°↔180°)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 69 }
  },
  {
    id: 'north_alley',
    name: 'HÀNH LANG CÀO PHÂN & DI CHUYỂN BẮC',
    shortLabel: 'Lối Cào Phân Bắc',
    icon: '',
    barnType: 'housing',
    dimensions: 'Rộng 4.1m × Dài 166.0m',
    realWorldDesc: 'Đường đi chính kết nối giữa ô nằm đệm cát và máng ăn TMR. Mặt sàn bê tông rãnh kim cương ma sát cao. Cánh cào phân hình chữ V kéo cáp tự động quét phân về hố chứa ngầm mỗi 2 giờ/lần giữ móng guốc luôn khô ráo.',
    realityCheck: 'Thực tế 100%: Cánh cào di chuyển siêu chậm (2m/phút) để bò chủ động bước qua mà không bị thương.',
    equipment: ['Cánh cào phân cáp kéo ngầm tự động', 'Mặt sàn rãnh chống trượt trượt móng', 'Gờ dẫn hướng thép'],
    cameras: 'CAM 05, 06, 07, 08, 09, 10 (Cự ly ~27m · 3 cặp đối đầu 0°↔180° · Bắt nét móng)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 138.5 }
  },
  {
    id: 'south_alley',
    name: 'HÀNH LANG CÀO PHÂN & DI CHUYỂN NAM',
    shortLabel: 'Lối Cào Phân Nam',
    icon: '',
    barnType: 'housing',
    dimensions: 'Rộng 4.1m × Dài 166.0m',
    realWorldDesc: 'Hành lang di chuyển song song phía Nam, bố trí cánh cào phân tự động độc lập. Bò di chuyển theo luồng tự nhiên từ ô đệm sang máng ăn và lối sang ngang.',
    realityCheck: 'Thực tế 100%: Bố trí đối xứng tâm tạo luồng thông gió tự nhiên xuyên phòng tối ưu.',
    equipment: ['Cánh cào phân tự động Nam', 'Hệ thống xối rửa rãnh thoát ngầm'],
    cameras: 'CAM 11, 12, 13, 14, 15, 16 (Cự ly ~27m · 3 cặp đối đầu 0°↔180° · Bắt nét móng)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 230.5 }
  },
  {
    id: 'south_cubicles',
    name: 'DÃY Ô NẰM ĐỆM CÁT PHÍA NAM (3 HÀNG)',
    shortLabel: 'Ô Nằm Đệm Cát Nam',
    icon: '',
    barnType: 'housing',
    dimensions: 'Rộng 10.0m × Dài 166.0m (150 ô nằm)',
    realWorldDesc: 'Dãy 150 ô nằm đệm cát phía Nam với kết cấu tương tự dãy Bắc. Trang bị 6 quạt trần HVLS 7.3m làm mát kết hợp giàn phun sương hạ nhiệt chuồng khi nhiệt độ ngoài trời > 28°C.',
    realityCheck: 'Thực tế 100%: Bò sữa xứ lạnh Holstein cần nhiệt độ < 24°C để không bị stress nhiệt giảm sản lượng sữa.',
    equipment: ['150 Khung ô chữ U', '6 Quạt trần HVLS 7.3m', 'Giàn phun ẩm làm mát tự động'],
    cameras: 'CAM 17, 18, 19, 20 (Cao 4.5m · Chúc 22° · 2 cặp đối đầu 0°↔180°)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 850, y: 300 }
  },
  {
    id: 'crossovers',
    name: '3 LỐI SANG NGANG, MÁNG NƯỚC & CHỔI MASSAGE',
    shortLabel: 'Lối Quay Đầu & Chổi Cọ',
    icon: '',
    barnType: 'housing',
    dimensions: 'Tại Mốc 40m, Mốc 83m (Giữa chuồng), Mốc 126m',
    realWorldDesc: 'Lối cắt ngang giúp bò quay đầu di chuyển giữa dãy Bắc và Nam mà không phải đi bộ suốt 166m. Bố trí máng nước inox phao cơ lưu lượng cao (bò uống 100-150L nước/ngày) và 2 chổi điện tử DeLaval tự xoay tít khi bò tì lưng vào gãi ngứa.',
    realityCheck: 'Thực tế 100%: Bò động dục thường tụ tập tại lối sang ngang và trạm chổi cọ lưng để nhảy đè.',
    equipment: ['Máng nước uống inox cách nhiệt phao cơ', '2 Chổi cọ massage xoay đa hướng', 'Cổng một chiều xoay'],
    cameras: 'CAM X-01, X-02, X-03, X-04 (Chuyên dụng Crossover · Hướng 90°/270° soi trực diện)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 865, y: 184.5 }
  }
];

export const MILKING_BARN_ZONES: BarnZone[] = [
  {
    id: 'holding_yard',
    name: 'SÂN CHỜ VẮT SỮA & CỔNG DỒN BÒ TỰ ĐỘNG',
    shortLabel: 'Sân Chờ & Cổng Dồn Đàn',
    icon: '',
    barnType: 'milking',
    dimensions: 'Rộng 18m × Dài 24m (Sức chứa 280 con)',
    realWorldDesc: 'Khu vực đàn bò tập kết trước ca vắt. Sàn bê tông có rãnh xẻ ma sát và đệm cao su êm chân. Cổng dồn bò thủy lực (Crowd Gate) di chuyển từ từ lùa đàn tiến về lối vào mâm xoay.',
    realityCheck: 'Thực tế 100%: Dàn quạt Cyclone & béc phun sương làm mát giúp bò thư giãn trước khi vắt sữa.',
    equipment: ['Cổng dồn bò thủy lực Crowd Gate', 'Dàn quạt áp lực âm làm mát', 'Hệ thống xối nước rửa sàn tự động'],
    cameras: 'CAM V-01 (Cao 4.5m · Chúc 25° · Giám sát 100% sân chờ)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 250, y: 180 }
  },
  {
    id: 'entry_rfid',
    name: 'LỐI VÀO MÂM XOAY & CỬA QUÉT THẺ TAI RFID',
    shortLabel: 'Lối Vào Mâm & Cổng RFID',
    icon: '',
    barnType: 'milking',
    dimensions: 'Hành lang dẫn hướng 1 chiều Dài 12m × Rộng 4m',
    realWorldDesc: 'Lối đi uốn cong dẫn từng con bò bước lên mâm xoay. Cổng quét RFID tự động đọc mã số cá thể trong 0.8 giây và truyền dữ liệu cho phần mềm SCADA gán vào số buồng mâm xoay.',
    realityCheck: 'Thực tế 100%: Cảm biến quang học đo tốc độ bước chân phát hiện bò ngập ngừng do đau móng.',
    equipment: ['Ăng-ten đọc RFID thẻ tai Allflex', 'Rào dẫn hướng thép mạ kẽm', 'Cảm biến quang chống kẹt chân'],
    cameras: 'CAM V-02 (Cao 3.2m · Chúc 20° · Giám sát cửa vào mâm)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 575, y: 200 }
  },
  {
    id: 'rotary_platform',
    name: 'MÂM XOAY VẮT SỮA CÔNG NGHIỆP 72 CHỖ',
    shortLabel: 'Mâm Xoay Vắt Sữa 72 Chỗ',
    icon: '',
    barnType: 'milking',
    dimensions: 'Đường kính D = 22m (72 Buồng vắt DeLaval / GEA)',
    realWorldDesc: 'Mâm xoay bê tông chịu lực quay chậm 1 vòng trong 10.5 phút. 72 con bò đứng hướng tâm đồng thời. Hệ thống đo lưu lượng sữa điện tử tự động ngắt hút khi dòng sữa cạn (< 0.2L/phút).',
    realityCheck: 'Thực tế 100%: Năng suất vắt 400 - 450 con bò/giờ với chỉ 2 - 3 nhân công vận hành.',
    equipment: ['Mâm xoay bê tông 72 buồng DeLaval', '72 Bộ giác hút điện tử Milk Meter', 'Cánh tay post-dipping robot'],
    cameras: 'CAM V-03 & CAM V-04 (Giám sát vùng gắn giác hút & toàn cảnh mâm xoay)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 920, y: 310 }
  },
  {
    id: 'operator_pit',
    name: 'HỐ THAO TÁC TRUNG TÂM & GẮN GIÁC HÚT',
    shortLabel: 'Hố Nhân Công & Sát Trùng',
    icon: '',
    barnType: 'milking',
    dimensions: 'Hố thao tác sâu 1.2m nằm ở tâm mâm xoay',
    realWorldDesc: 'Khu vực công nhân hoặc robot đứng ngang tầm bầu vú bò để: vệ sinh vú, vắt bỏ tia sữa đầu (fore-stripping), gắn giác hút tự động và theo dõi màn hình cảm ứng SCADA.',
    realityCheck: 'Thực tế 100%: Độ sâu 1.2m giúp công nhân thao tác thẳng lưng, không bị mỏi khi làm ca dài.',
    equipment: ['Hệ thống cấp nước ấm 42°C', 'Màn hình cảm ứng SCADA vắt sữa', 'Khay đựng dung dịch thử CMT'],
    cameras: 'CAM V-03 (Soi trực diện bầu vú và thao tác gắn cốc)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 920, y: 184 }
  },
  {
    id: 'gait_inspection',
    name: 'HÀNH LANG LỐI RA & SOI DÁNG ĐI AI (POSE GAIT)',
    shortLabel: 'Soi Dáng Đi AI Lối Ra',
    icon: '',
    barnType: 'milking',
    dimensions: 'Hành lang dẫn hướng 1 chiều Dài 18m × Rộng 10m',
    realWorldDesc: 'Ngay khi rời mâm xoay, camera AI (Pose 18 Keypoints) tự động theo dõi sải chân và độ cong sống lưng để đánh giá dáng đi (Gait Score 1-5). Bò khỏe bước thẳng về chuồng; bò có dấu hiệu đau móng được tách sang ô khám.',
    realityCheck: 'Thực tế 100%: Hệ thống AI Computer Vision đo góc gù lưng và nhịp khập khiễng theo thời gian thực.',
    equipment: ['Camera AI Pose 18-Keypoint', 'Hành lang dẫn hướng 1 chiều', 'Hố nhúng móng khử trùng'],
    cameras: 'CAM V-05 (Soi khung xương bước chân & phát hiện đau móng)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 1255, y: 250 }
  },
  {
    id: 'vet_quarantine',
    name: 'KHU CÁCH LY THÚ Y & KIỂM TRA MÓNG T-02',
    shortLabel: 'Khu Khám Thú Y T-02',
    icon: '',
    barnType: 'milking',
    dimensions: 'Ô kiểm tra thú y 16m × 12m',
    realWorldDesc: 'Khu vực dành riêng cho các cá thể bò được AI phát hiện có vấn đề về sức khỏe hoặc đau móng cần kiểm tra thực tế. Bác sĩ thú y và thợ gọt móng tiến hành xử lý tại chuồng.',
    realityCheck: 'Thực tế 100%: Bố trí cạnh lối ra để xử lý kịp thời các ca khập khiễng phát hiện từ camera.',
    equipment: ['Gióng cố định khám thú y', 'Bàn nâng chăm sóc móng', 'Tủ dụng cụ thú y'],
    cameras: 'CAM V-06 (Giám sát ô khám bệnh xá T-02 & phục hồi)',
    accentColor: '#ffffff',
    glassBg: 'rgba(255, 255, 255, 0.08)',
    svgBadgePos: { x: 1255, y: 75 }
  }
];
