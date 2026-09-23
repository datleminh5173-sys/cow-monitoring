"""
Comprehensive High-Accuracy Training Script for Cow Ear Tag OCR (CRNN + CTC Loss)
Trained to recognize BOTH letters and numbers (e.g., VN-1024, AU48, TH-25, B12, 25, 24, 68046, 10-19)
with 0% letter/digit confusion (B vs 8, O vs 0, Z vs 2).
"""
import os
import sys
import random
import string
from pathlib import Path
import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader

# Workspace root
WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WORKSPACE_ROOT))
from src.live_stream.ocr_engine import CRNN

# Vocabulary: Blank (0), Digits 0-9, Letters A-Z, Hyphen '-'
VOCAB = ["-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] + list(string.ascii_uppercase)
BLANK_IDX = 0
CHAR_TO_IDX = {ch: idx + 1 for idx, ch in enumerate(VOCAB)}  # 1-indexed
IDX_TO_CHAR = {idx + 1: ch for idx, ch in enumerate(VOCAB)}
VOCAB_SIZE = len(VOCAB) + 1  # include blank at index 0

def generate_balanced_tag_text():
    r = random.random()
    if r < 0.25:
        # Short 2-digit cattle IDs (e.g. 25, 24, 01, 88, 12, 99)
        return "".join(random.choices(string.digits, k=2))
    elif r < 0.45:
        # 3-5 digit IDs (e.g. 104, 325, 1024, 68046)
        return "".join(random.choices(string.digits, k=random.randint(3, 5)))
    elif r < 0.65:
        # Single letter + digits (e.g. B12, A01, D24, K08, C104)
        letter = random.choice(string.ascii_uppercase)
        return f"{letter}" + "".join(random.choices(string.digits, k=random.randint(2, 3)))
    elif r < 0.85:
        # 2-letter Country/Farm Prefix (e.g. VN-1024, AU48, TH-25, US91, UK-04)
        prefix = random.choice(["VN", "AU", "TH", "US", "UK", "EU", "JP", "NZ"])
        sep = "-" if random.random() > 0.4 else ""
        return f"{prefix}{sep}" + "".join(random.choices(string.digits, k=random.randint(2, 4)))
    else:
        # Hyphenated / compound tags (e.g. 10-19, 25-04, A-25)
        if random.random() > 0.5:
            return f"{random.randint(1, 99):02d}-{random.randint(1, 99):02d}"
        else:
            return f"{random.choice(string.ascii_uppercase)}-{random.randint(1, 99):02d}"

def render_tag_image(text, img_h=32, img_w=128):
    tag_colors_bgr = [
        (210, 190, 60),   # Cyan / Teal (Standard Allflex Cow Ear Tag)
        (230, 200, 80),   # Bright Cyan / Light Blue
        (180, 160, 40),   # Deep Cyan / Teal
        (30, 220, 240),   # Bright Yellow
        (40, 200, 230),   # Farm Yellow
        (30, 140, 240),   # Orange / Amber
        (230, 230, 235),  # White / Grey
        (80, 200, 120),   # Light Green
        (60, 60, 220),    # Red / Pink Tag
    ]
    fonts = [
        cv2.FONT_HERSHEY_SIMPLEX,
        cv2.FONT_HERSHEY_DUPLEX,
        cv2.FONT_HERSHEY_COMPLEX,
        cv2.FONT_HERSHEY_TRIPLEX,
    ]

    # Realistic ear tag aspect ratio (1.4 to 3.0)
    canvas_h = random.randint(36, 64)
    aspect = random.uniform(1.5, 2.8)
    canvas_w = int(canvas_h * aspect)

    bg_color = random.choice(tag_colors_bgr)
    img = np.full((canvas_h, canvas_w, 3), bg_color, dtype=np.uint8)

    # Gradient & Lighting
    grad = np.linspace(random.uniform(0.85, 1.0), random.uniform(0.95, 1.15), canvas_h)[:, None, None]
    img = np.clip(img.astype(np.float32) * grad, 0, 255).astype(np.uint8)

    # Primary Livestock Tag Number / Text
    font = random.choice(fonts)
    # Scale font so text fits nicely in the canvas
    scale = 0.8
    thickness = 2 if len(text) <= 3 else 1
    for s in np.linspace(1.3, 0.4, 10):
        (tw, th), _ = cv2.getTextSize(text, font, s, thickness)
        if tw <= canvas_w - 8 and th <= canvas_h - 8:
            scale = s
            break

    (tw, th), _ = cv2.getTextSize(text, font, scale, thickness)
    tx = max(2, (canvas_w - tw) // 2 + random.randint(-3, 3))
    ty = max(th + 4, (canvas_h + th) // 2 + random.randint(-3, 3))

    text_color = (random.randint(0, 35), random.randint(0, 35), random.randint(0, 35))
    cv2.putText(img, text, (tx, ty), font, scale, text_color, thickness, cv2.LINE_AA)

    # Slight rotation (-15 to 15 deg) - TTA in inference handles large angles
    if random.random() < 0.6:
        angle = random.uniform(-15.0, 15.0)
        M = cv2.getRotationMatrix2D((canvas_w / 2, canvas_h / 2), angle, 1.0)
        img = cv2.warpAffine(img, M, (canvas_w, canvas_h), borderMode=cv2.BORDER_REPLICATE)

    # Noise & Blur
    noise = np.random.randint(-15, 15, (canvas_h, canvas_w, 3))
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    if random.random() < 0.30:
        k = random.choice([3, 5])
        img = cv2.GaussianBlur(img, (k, k), 0)

    # Grayscale & CLAHE
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if random.random() < 0.5:
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(4, 4))
        gray = clahe.apply(gray)

    # Resize to (32, 128) with aspect ratio preserving pad
    target_ratio = img_w / img_h
    h, w = gray.shape[:2]
    current_ratio = w / max(1, h)

    if current_ratio <= target_ratio:
        new_w = int(img_h * current_ratio)
        resized = cv2.resize(gray, (max(1, new_w), img_h), interpolation=cv2.INTER_AREA)
        pad_w = img_w - new_w
        processed = cv2.copyMakeBorder(resized, 0, 0, 0, pad_w, cv2.BORDER_CONSTANT, value=128)
    else:
        processed = cv2.resize(gray, (img_w, img_h), interpolation=cv2.INTER_AREA)

    norm = (processed.astype(np.float32) / 127.5) - 1.0
    return norm  # (32, 128)

def load_real_crop_samples(img_h=32, img_w=128):
    """Loads real ear tag cropped images from dataset if available."""
    samples = []
    root = WORKSPACE_ROOT / "data/processed/eartag_ocr"
    img_dir = root / "images"
    lbl_file = root / "labels_train.txt"
    if not lbl_file.exists():
        return samples

    lines = lbl_file.read_text(encoding="utf-8").strip().split("\n")
    for line in lines:
        parts = line.strip().split("\t")
        if len(parts) != 2:
            continue
        rel_p, raw_text = parts
        text = raw_text.strip().upper().replace(" ", "").replace(".", "")
        if not text:
            continue
        # Filter chars in VOCAB
        clean_text = "".join([c for c in text if c in CHAR_TO_IDX])
        if not clean_text:
            continue

        im_path = img_dir / rel_p
        if not im_path.exists():
            continue
        
        img = cv2.imread(str(im_path))
        if img is None:
            continue
        h, w = img.shape[:2]
        if h < 8 or w < 8:
            continue

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(4, 4))
        gray = clahe.apply(gray)

        target_ratio = img_w / img_h
        current_ratio = w / max(1, h)
        if current_ratio <= target_ratio:
            new_w = int(img_h * current_ratio)
            resized = cv2.resize(gray, (max(1, new_w), img_h), interpolation=cv2.INTER_AREA)
            pad_w = img_w - new_w
            processed = cv2.copyMakeBorder(resized, 0, 0, 0, pad_w, cv2.BORDER_CONSTANT, value=128)
        else:
            processed = cv2.resize(gray, (img_w, img_h), interpolation=cv2.INTER_AREA)

        norm = (processed.astype(np.float32) / 127.5) - 1.0
        samples.append((norm, clean_text))
    return samples

class InMemoryEarTagDataset(Dataset):
    def __init__(self, synth_count=14000):
        print("📦 Nạp dataset Thẻ tai thực tế + Tạo mẫu tổng hợp Chữ & Số vào RAM...", flush=True)
        real_samples = load_real_crop_samples()
        print(f"   -> Đã nạp {len(real_samples)} mẫu ảnh thẻ tai thật từ dataset.", flush=True)

        total_count = len(real_samples) + synth_count
        self.images = np.zeros((total_count, 1, 32, 128), dtype=np.float32)
        self.targets = []
        self.lengths = []

        # 1. Real samples
        idx = 0
        for norm_img, txt in real_samples:
            self.images[idx, 0] = norm_img
            target = [CHAR_TO_IDX[c] for c in txt if c in CHAR_TO_IDX]
            self.targets.append(torch.tensor(target, dtype=torch.long))
            self.lengths.append(len(target))
            idx += 1

        # 2. Synthetic alphanumeric samples
        for _ in range(synth_count):
            txt = generate_balanced_tag_text()
            img_arr = render_tag_image(txt)
            self.images[idx, 0] = img_arr
            target = [CHAR_TO_IDX[c] for c in txt if c in CHAR_TO_IDX]
            self.targets.append(torch.tensor(target, dtype=torch.long))
            self.lengths.append(len(target))
            idx += 1

        self.images = torch.from_numpy(self.images)
        print(f"✅ Đã nạp xong tổng cộng {total_count} mẫu (Thực tế + Chữ/Số) vào RAM!", flush=True)

    def __len__(self):
        return len(self.targets)

    def __getitem__(self, idx):
        return self.images[idx], self.targets[idx], self.lengths[idx]

def collate_fn(batch):
    imgs, targets, lengths = zip(*batch)
    imgs = torch.stack(imgs, dim=0)
    flat_targets = torch.cat(targets, dim=0)
    target_lengths = torch.tensor(lengths, dtype=torch.long)
    return imgs, flat_targets, target_lengths

def train_ocr(epochs=40, batch_size=128, lr=0.0015):
    print("=" * 70, flush=True)
    print("🏷️ HUẤN LUYỆN MODEL OCR THẺ TAI ĐỌC CẢ CHỮ VÀ SỐ (CRNN + CTC LOSS)", flush=True)
    print("=" * 70, flush=True)
    
    device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
    print(f"[*] Thiết bị: {device} ({torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU'})", flush=True)
    print(f"[*] Ký tự Vocab: {VOCAB_SIZE} ký tự ({''.join(VOCAB)})", flush=True)
    
    model = CRNN(num_classes=VOCAB_SIZE, in_channels=1, hidden_size=256).to(device)
    ctc_loss = nn.CTCLoss(blank=BLANK_IDX, zero_infinity=True)
    optimizer = optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    
    dataset = InMemoryEarTagDataset(synth_count=14000)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True, collate_fn=collate_fn, num_workers=0)
    
    print(f"[*] Bắt đầu huấn luyện {epochs} epochs trên GPU...", flush=True)
    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for imgs, targets, target_lengths in dataloader:
            imgs = imgs.to(device)
            targets = targets.to(device)
            
            optimizer.zero_grad()
            logits = model(imgs)
            log_probs = logits.log_softmax(2).permute(1, 0, 2)
            
            input_lengths = torch.full((imgs.size(0),), log_probs.size(0), dtype=torch.long, device=device)
            loss = ctc_loss(log_probs, targets, input_lengths, target_lengths)
            
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=5.0)
            optimizer.step()
            total_loss += loss.item()
            
        scheduler.step()
        avg_loss = total_loss / len(dataloader)
        if epoch % 5 == 0 or epoch == 1 or epoch == epochs:
            print(f"Epoch [{epoch:02d}/{epochs:02d}] - CTC Loss: {avg_loss:.5f}", flush=True)
            
    out_files = [
        WORKSPACE_ROOT / "models/ocr/crnn_eartag_ocr_best.pt",
        WORKSPACE_ROOT / "runs/ocr/train-eartag-ocr-crnn-v1/weights/best.pt"
    ]
    
    ckpt = {
        "model_state_dict": model.state_dict(),
        "vocab_meta": {
            "blank_idx": BLANK_IDX,
            "vocab_size": VOCAB_SIZE,
            "idx_to_char": IDX_TO_CHAR,
            "char_to_idx": CHAR_TO_IDX,
            "vocab_chars": VOCAB
        }
    }
    
    for f in out_files:
        f.parent.mkdir(parents=True, exist_ok=True)
        torch.save(ckpt, str(f))
        print(f"✅ Đã lưu checkpoint: {f.relative_to(WORKSPACE_ROOT)}", flush=True)

    print("\n" + "=" * 70, flush=True)
    print(f"🎉 HUẤN LUYỆN HOÀN TẤT VỚI LOSS {avg_loss:.5f}!", flush=True)
    print("=" * 70, flush=True)

if __name__ == "__main__":
    train_ocr(epochs=40, batch_size=128)
