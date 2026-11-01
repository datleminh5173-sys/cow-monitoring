import os, sys

sys.stdout.reconfigure(encoding='utf-8')

# 1. Update settingsStore.ts
path_s = 'web/src/lib/settingsStore.ts'
with open(path_s, 'r', encoding='utf-8') as f:
    text = f.read()
text = text.replace("engineType: 'pytorch' | 'tensorrt' | 'openvino';", "engineType: 'standard' | 'gpu_tensor' | 'edge_npu';")
text = text.replace("engineType: 'pytorch',", "engineType: 'standard',")
with open(path_s, 'w', encoding='utf-8') as f:
    f.write(text)
print("Updated settingsStore.ts")

# 2. Update AiVisionSettingsModal.tsx
path_a = 'web/src/components/AiVisionSettingsModal.tsx'
with open(path_a, 'r', encoding='utf-8') as f:
    text = f.read()
text = text.replace("{ id: 'pytorch', label: 'Tiêu Chuẩn' },", "{ id: 'standard', label: 'Tiêu Chuẩn' },")
text = text.replace("{ id: 'tensorrt', label: 'GPU Tensor' },", "{ id: 'gpu_tensor', label: 'GPU Tensor' },")
text = text.replace("{ id: 'openvino', label: 'Edge NPU' },", "{ id: 'edge_npu', label: 'Edge NPU' },")
text = text.replace("localCfg.engineType === 'pytorch'", "localCfg.engineType === 'standard'")
text = text.replace("localCfg.engineType === 'tensorrt'", "localCfg.engineType === 'gpu_tensor'")
text = text.replace("localCfg.engineType === 'openvino'", "localCfg.engineType === 'edge_npu'")
with open(path_a, 'w', encoding='utf-8') as f:
    f.write(text)
print("Updated AiVisionSettingsModal.tsx")

# 3. Update AdminPortalView.tsx
path_p = 'web/src/components/AdminPortalView.tsx'
with open(path_p, 'r', encoding='utf-8') as f:
    text = f.read()
text = text.replace("const [selectedEngine, setSelectedEngine] = useState<'tensorrt' | 'cuda' | 'openvino'>('tensorrt');",
                    "const [selectedEngine, setSelectedEngine] = useState<'gpu_tensor' | 'dedicated' | 'edge_npu'>('gpu_tensor');")
text = text.replace("{ id: 'tensorrt', name: 'Tăng Tốc Phần Cứng GPU (Siêu tốc 4.2ms)' }",
                    "{ id: 'gpu_tensor', name: 'Tăng Tốc Phần Cứng GPU (Siêu tốc 4.2ms)' }")
text = text.replace("{ id: 'cuda', name: 'Bộ Xử Lý Thị Giác Chuyên Dụng (12.8ms)' }",
                    "{ id: 'dedicated', name: 'Bộ Xử Lý Thị Giác Chuyên Dụng (12.8ms)' }")
text = text.replace("{ id: 'openvino', name: 'Bộ Xử Lý Biên Edge NPU (24.5ms)' }",
                    "{ id: 'edge_npu', name: 'Bộ Xử Lý Biên Edge NPU (24.5ms)' }")
with open(path_p, 'w', encoding='utf-8') as f:
    f.write(text)
print("Updated AdminPortalView.tsx")
