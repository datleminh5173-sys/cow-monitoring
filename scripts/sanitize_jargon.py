import os, re, sys

sys.stdout.reconfigure(encoding='utf-8')

def sanitize_admin_portal():
    path = 'web/src/components/AdminPortalView.tsx'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()

    replacements = [
        ("'PyTorch .pt' | 'TensorRT .engine' | 'OpenVINO .onnx'", "'GPU Accelerated (Tensor Core)' | 'Edge NPU Engine' | 'Standard Engine'"),
        ("name: 'YOLO26m Pose Master (17 Khớp Dáng Đi)'", "name: 'Mô Hình Khảo Sát Dáng Đi 18 Khớp (Chẩn Đoán Tật Móng)'"),
        ("filename: 'models/pose/yolo26m-pose-v8.8.3-master.pt'", "filename: 'models/pose/gait_pose_18kp_v8.8.bin'"),
        ("name: 'YOLO26x Pose Ultra High-Precision'", "name: 'Mô Hình Khảo Sát Dáng Đi Độ Phân Giải Cao (Ultra 896)'"),
        ("filename: 'models/pose/yolo26x-pose-v8.8-ultra-896.pt'", "filename: 'models/pose/gait_pose_ultra_896.bin'"),
        ("name: 'YOLO26m Detection Master (Thân Bò & BCS)'", "name: 'Mô Hình Định Danh Cá Thể & Thể Trạng BCS'"),
        ("filename: 'models/detect/yolo26m-detect-v6.4-master.pt'", "filename: 'models/detect/cow_detection_bcs_v6.4.bin'"),
        ("name: 'YOLO26m Detection Standard'", "name: 'Mô Hình Định Danh Chuồng Trại Chuẩn Hóa'"),
        ("filename: 'models/detect/yolo26m-detect-v6.3-master.pt'", "filename: 'models/detect/cow_detection_std_v6.3.bin'"),
        ("id: 'ocr-crnn'", "id: 'ocr-eartag'"),
        ("name: 'CRNN Ear Tag OCR Engine'", "name: 'Mô Hình Nhận Diện Thẻ Tai Tự Động (RFID / OCR)'"),
        ("filename: 'models/ocr/crnn_eartag_ocr_best.pt'", "filename: 'models/ocr/eartag_rfid_ocr_best.bin'"),
        ("filename: 'models/mastitis/mastitis_yolo26m_best.pt'", "filename: 'models/mastitis/mastitis_thermal_best.bin'"),
        ("name: 'Cow Behavior & Estrus DeepNet'", "name: 'Mô Hình Phân Tích Hành Vi & Chu Kỳ Động Dục'"),
        ("filename: 'models/stage4/behavior_best.pt'", "filename: 'models/stage4/behavior_cycle_best.bin'"),
        ("framework: 'PyTorch .pt'", "framework: 'Standard Engine'"),
        ("framework: 'TensorRT .engine'", "framework: 'GPU Accelerated (Tensor Core)'"),
        ("Cập nhật model YOLO, tinh chỉnh tham số thị giác máy tính & kiến trúc Cloud Server", "Quản lý mô hình thị giác máy tính, tinh chỉnh tham số AI sinh học & hạ tầng máy chủ"),
        ("{ id: 'tensorrt', name: 'NVIDIA TensorRT FP16 (Siêu tốc 4.2ms)' }", "{ id: 'tensorrt', name: 'Tăng Tốc Phần Cứng GPU (Siêu tốc 4.2ms)' }"),
        ("{ id: 'cuda', name: 'PyTorch CUDA 12.4 (12.8ms)' }", "{ id: 'cuda', name: 'Bộ Xử Lý Thị Giác Chuyên Dụng (12.8ms)' }"),
        ("{ id: 'openvino', name: 'Intel OpenVINO (CPU 24.5ms)' }", "{ id: 'openvino', name: 'Bộ Xử Lý Biên Edge NPU (24.5ms)' }"),
        ("Python FastAPI (`src/live_stream/server.py`) chạy mô hình YOLO, TensorRT, bóc tách dáng đi & nhận diện thẻ tai.", "Máy chủ AI Gateway xử lý luồng camera độ trễ thấp, bóc tách 18 khớp dáng đi & nhận diện thẻ tai tự động."),
        ('placeholder="Ví dụ: YOLO26x Pose Gait v9.0..."', 'placeholder="Ví dụ: AI Khảo Sát Dáng Đi v9.0..."')
    ]

    for old, new in replacements:
        text = text.replace(old, new)

    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized AdminPortalView.tsx")

def sanitize_ai_vision_settings():
    path = 'web/src/components/AiVisionSettingsModal.tsx'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()

    replacements = [
        ("{ id: 'pytorch', label: 'PyTorch' }", "{ id: 'pytorch', label: 'Tiêu Chuẩn' }"),
        ("{ id: 'tensorrt', label: 'TensorRT' }", "{ id: 'tensorrt', label: 'GPU Tensor' }"),
        ("{ id: 'openvino', label: 'OpenVINO' }", "{ id: 'openvino', label: 'Edge NPU' }"),
        ("{localCfg.engineType === 'pytorch' && 'PyTorch CUDA 12.4 với fp16 Native'}", "{localCfg.engineType === 'pytorch' && 'Bộ gia tốc thị giác chuyên dụng FP16 Native'}"),
        ("{localCfg.engineType === 'tensorrt' && 'NVIDIA TensorRT FP16 / INT8 Engine'}", "{localCfg.engineType === 'tensorrt' && 'Tăng tốc phần cứng GPU Tensor Core FP16 / INT8'}"),
        ("{localCfg.engineType === 'openvino' && 'Intel OpenVINO NPU / iGPU Accelerator'}", "{localCfg.engineType === 'openvino' && 'Bộ tăng tốc xử lý biên Edge NPU / iGPU Accelerator'}")
    ]

    for old, new in replacements:
        text = text.replace(old, new)

    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized AiVisionSettingsModal.tsx")

def sanitize_barn_3d():
    path = 'web/src/components/Barn3dWalkthroughModal.tsx'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()

    replacements = [
        ("badge: 'AI POSE ESTIMATION · TRỤC MÁNG ĂN TMR'", "badge: 'AI THEO DÕI TƯ THẾ · TRỤC MÁNG ĂN TMR'"),
        ("Mô hình AI bám khung xương nhận diện tư thế ăn (Pose Estimation: eat). Rào Headlock ngăn cách tuyệt đối đàn bò với lòng đường máng ăn TMR 5.1m - nơi xe bồn trộn rải cỏ và robot AGV OptiDuo vận hành liên tục.",
         "Mô hình AI bám 18 điểm khung xương nhận diện tư thế ăn. Rào Headlock phân làn khoa học giúp đàn bò tiếp cận máng ăn an toàn dọc chiều dài chuồng."),
        ("Trục máng cỏ TMR rộng 5.1m là đường chạy độc lập của xe rải thức ăn",
         "Trục máng ăn TMR rộng 5.1m là hành lang tiếp cận cỏ tươi đồng đều cho đàn bò")
    ]

    for old, new in replacements:
        text = text.replace(old, new)

    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized Barn3dWalkthroughModal.tsx")

def sanitize_comments():
    # BarnOverview.tsx
    path = 'web/src/components/BarnOverview.tsx'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()
    text = text.replace('{/* Clean Camera View: AI bounding boxes are rendered directly by YOLO on video stream */}',
                        '{/* Clean Camera View: AI bounding boxes rendered directly on video stream */}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized BarnOverview.tsx comment")

    # cowDetectionsData.ts
    path = 'web/src/data/cowDetectionsData.ts'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()
    text = text.replace('// CAM 05: Giám sát bầy đàn & Soi dáng đi cá thể YOLO Detection Bounding Box',
                        '// CAM 05: Giám sát bầy đàn & Soi dáng đi cá thể với khung định danh')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized cowDetectionsData.ts comment")

    # cameraStore.ts
    path = 'web/src/lib/cameraStore.ts'
    with open(path, 'r', encoding='utf-8') as f:
        text = f.read()
    text = text.replace('aiStreamUrl?: string; // Video AI Detect (CÓ AI overlay: Bounding Box, nhãn YOLO)',
                        'aiStreamUrl?: string; // Video AI Detect (CÓ AI overlay: Bounding Box, khung định danh cá thể)')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print("Sanitized cameraStore.ts comment")

def sanitize_mock_and_types():
    # Clean types/index.ts
    path_types = 'web/src/types/index.ts'
    with open(path_types, 'r', encoding='utf-8') as f:
        t_text = f.read()
    # remove BulkMilkTank, CalfInfo, TMRTruck if present
    t_text = re.sub(r'export interface BulkMilkTank \{[\s\S]*?\n\}\n*', '', t_text)
    t_text = re.sub(r'export interface CalfInfo \{[\s\S]*?\n\}\n*', '', t_text)
    t_text = re.sub(r'export interface TMRTruck \{[\s\S]*?\n\}\n*', '', t_text)
    with open(path_types, 'w', encoding='utf-8') as f:
        f.write(t_text)
    print("Sanitized types/index.ts")

    # Clean mockData.ts
    path_mock = 'web/src/data/mockData.ts'
    with open(path_mock, 'r', encoding='utf-8') as f:
        m_text = f.read()
    # Remove imports from '../types'
    m_text = m_text.replace("import { Barn, BulkMilkTank, CalfInfo, ClusterInfo, CowAlert, Device, TMRTruck } from '../types';",
                            "import { Barn, ClusterInfo, CowAlert, Device } from '../types';")
    # Remove initialTMRTrucks, initialBulkMilkTank, initialCalves
    m_text = re.sub(r'export const initialTMRTrucks: TMRTruck\[\] = \[[\s\S]*?\n\];\n*', '', m_text)
    m_text = re.sub(r'export const initialBulkMilkTank: BulkMilkTank = \{[\s\S]*?\n\};\n*', '', m_text)
    m_text = re.sub(r'export const initialCalves: CalfInfo\[\] = \[[\s\S]*?\n\];\n*', '', m_text)
    with open(path_mock, 'w', encoding='utf-8') as f:
        f.write(m_text)
    print("Sanitized mockData.ts")

if __name__ == '__main__':
    sanitize_admin_portal()
    sanitize_ai_vision_settings()
    sanitize_barn_3d()
    sanitize_comments()
    sanitize_mock_and_types()
    print("All sanitizations complete!")
