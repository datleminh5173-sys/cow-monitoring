import os
import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
except Exception:
    pass

import time
import json
import argparse
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader


# =========================================================================
# 1. 🧠 CRNN MODEL ARCHITECTURE (CNN + BiLSTM + CTC)
# =========================================================================
class CRNN(nn.Module):
    def __init__(self, num_classes: int, in_channels: int = 1, hidden_size: int = 256):
        super().__init__()
        self.num_classes = num_classes

        # CNN Feature Extractor
        # Preserves sequence length via (2, 1) pooling in upper layers
        self.cnn = nn.Sequential(
            nn.Conv2d(in_channels, 64, kernel_size=3, stride=1, padding=1),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2, stride=2),  # (B, 64, H/2, W/2)

            nn.Conv2d(64, 128, kernel_size=3, stride=1, padding=1),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2, stride=2),  # (B, 128, H/4, W/4)

            nn.Conv2d(128, 256, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm2d(256),
            nn.ReLU(inplace=True),

            nn.Conv2d(256, 256, kernel_size=3, stride=1, padding=1),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=(2, 2), stride=(2, 1), padding=(0, 1)),  # (B, 256, H/8, W_seq)

            nn.Conv2d(256, 512, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm2d(512),
            nn.ReLU(inplace=True),

            nn.Conv2d(512, 512, kernel_size=3, stride=1, padding=1),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=(2, 2), stride=(2, 1), padding=(0, 1)),

            nn.Conv2d(512, 512, kernel_size=(2, 1), stride=(2, 1), padding=0),
            nn.BatchNorm2d(512),
            nn.ReLU(inplace=True),
        )

        # 2-layer Bidirectional LSTM
        self.rnn = nn.LSTM(
            input_size=512,
            hidden_size=hidden_size,
            num_layers=2,
            bidirectional=True,
            batch_first=True,
            dropout=0.2
        )

        # Linear Classifier Projection to Vocab
        self.fc = nn.Linear(hidden_size * 2, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (Batch, Channels, H=32, W=128)
        feats = self.cnn(x)  # (Batch, 512, 1, Seq_len)
        feats = feats.squeeze(2)  # (Batch, 512, Seq_len)
        feats = feats.permute(0, 2, 1)  # (Batch, Seq_len, 512)

        rnn_out, _ = self.rnn(feats)  # (Batch, Seq_len, hidden_size * 2)
        logits = self.fc(rnn_out)     # (Batch, Seq_len, num_classes)
        return logits


# =========================================================================
# 2. 📦 DATASET & AUGMENTATION
# =========================================================================
class EarTagOCRDataset(Dataset):
    def __init__(self, data_root: Path, label_file: str, char_to_idx: dict, img_h: int = 32, img_w: int = 128, is_train: bool = True):
        self.data_root = data_root
        self.img_dir = data_root / "images"
        self.char_to_idx = char_to_idx
        self.img_h = img_h
        self.img_w = img_w
        self.is_train = is_train

        self.samples = []
        with open(data_root / label_file, "r", encoding="utf-8") as f:
            for line in f:
                parts = line.strip().split("\t")
                if len(parts) == 2:
                    rel_path, text = parts
                    self.samples.append((rel_path, text))

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int):
        rel_path, text = self.samples[idx]
        img_path = self.img_dir / rel_path

        im = cv2.imread(str(img_path), cv2.IMREAD_GRAYSCALE)
        if im is None:
            im = np.zeros((self.img_h, self.img_w), dtype=np.uint8)

        # Resize preserving aspect ratio with padding
        h, w = im.shape[:2]
        target_ratio = self.img_w / self.img_h
        current_ratio = w / max(1, h)

        if current_ratio <= target_ratio:
            new_w = int(self.img_h * current_ratio)
            resized = cv2.resize(im, (max(1, new_w), self.img_h), interpolation=cv2.INTER_AREA)
            pad_w = self.img_w - new_w
            processed = cv2.copyMakeBorder(resized, 0, 0, 0, pad_w, cv2.BORDER_CONSTANT, value=128)
        else:
            processed = cv2.resize(im, (self.img_w, self.img_h), interpolation=cv2.INTER_AREA)

        # Light training augmentations (Contrast / Invert / Noise)
        if self.is_train:
            if np.random.rand() > 0.6:
                # Random contrast
                alpha = np.random.uniform(0.8, 1.25)
                processed = np.clip(processed.astype(np.float32) * alpha, 0, 255).astype(np.uint8)
            if np.random.rand() > 0.8:
                # Slight Gaussian blur
                processed = cv2.GaussianBlur(processed, (3, 3), 0)

        # Normalize to [-1.0, 1.0]
        norm = (processed.astype(np.float32) / 127.5) - 1.0
        tensor_img = torch.from_numpy(norm).unsqueeze(0)  # (1, 32, 128)

        # Convert text to tensor indices
        target_indices = [self.char_to_idx[c] for c in text if c in self.char_to_idx]
        target_tensor = torch.tensor(target_indices, dtype=torch.long)

        return tensor_img, target_tensor, text


def ocr_collate_fn(batch):
    images, targets, texts = zip(*batch)
    images = torch.stack(images, dim=0)

    target_lengths = torch.tensor([len(t) for t in targets], dtype=torch.long)
    targets_concat = torch.cat(targets, dim=0)
    return images, targets_concat, target_lengths, texts


# =========================================================================
# 3. 🎯 CTC GREEDY DECODER
# =========================================================================
def ctc_greedy_decode(logits: torch.Tensor, idx_to_char: dict, blank_idx: int = 0) -> list[str]:
    """Decodes logits (Batch, Seq_Len, Num_Classes) via best-path greedy CTC decoding."""
    preds = torch.argmax(logits, dim=2).cpu().numpy()  # (Batch, Seq_Len)
    results = []

    for row in preds:
        char_list = []
        prev_token = -1
        for token in row:
            if token != blank_idx and token != prev_token:
                if token in idx_to_char:
                    char_list.append(idx_to_char[token])
            prev_token = token
        results.append("".join(char_list))
    return results


# =========================================================================
# 4. 🚀 MAIN TRAINING LOOP
# =========================================================================
def main():
    parser = argparse.ArgumentParser(description="Train Cow Ear Tag Character Recognition (CRNN + CTC)")
    parser.add_argument("--data-dir", type=str, default="data/processed/eartag_ocr")
    parser.add_argument("--epochs", type=int, default=35, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=64, help="Batch size")
    parser.add_argument("--lr", type=float, default=0.0008, help="Initial learning rate")
    parser.add_argument("--device", type=str, default="0", help="CUDA device index or cpu")
    parser.add_argument("--img-h", type=int, default=32, help="Input height")
    parser.add_argument("--img-w", type=int, default=128, help="Input width")
    parser.add_argument("--name", type=str, default="train-eartag-ocr-crnn-v1", help="Run identifier")
    args = parser.parse_args()

    device = torch.device(f"cuda:{args.device}" if torch.cuda.is_available() and args.device != "cpu" else "cpu")
    print(f"⚡ Using device: {device} ({torch.cuda.get_device_name(device) if device.type == 'cuda' else 'CPU'})")

    data_dir = Path(args.data_dir).resolve()
    vocab_file = data_dir / "vocab.json"
    if not vocab_file.exists():
        print(f"❌ Vocab file not found at: {vocab_file}. Run scripts/prepare_eartag_ocr_dataset.py first!")
        sys.exit(1)

    with open(vocab_file, "r", encoding="utf-8") as f:
        vocab_meta = json.load(f)

    char_to_idx = vocab_meta["char_to_idx"]
    idx_to_char = {int(k): v for k, v in vocab_meta["idx_to_char"].items()}
    vocab_size = vocab_meta["vocab_size"]
    blank_idx = vocab_meta["blank_idx"]

    print(f"🔤 Vocab size: {vocab_size} classes | Chars: {vocab_meta['characters']}")

    # Setup Datasets & DataLoaders
    train_ds = EarTagOCRDataset(data_dir, "labels_train.txt", char_to_idx, img_h=args.img_h, img_w=args.img_w, is_train=True)
    val_ds = EarTagOCRDataset(data_dir, "labels_val.txt", char_to_idx, img_h=args.img_h, img_w=args.img_w, is_train=False)

    print(f"📊 Dataset Loaded: {len(train_ds)} train samples | {len(val_ds)} validation samples")

    train_loader = DataLoader(
        train_ds, batch_size=args.batch_size, shuffle=True,
        num_workers=0, collate_fn=ocr_collate_fn, pin_memory=True
    )
    val_loader = DataLoader(
        val_ds, batch_size=args.batch_size, shuffle=False,
        num_workers=0, collate_fn=ocr_collate_fn, pin_memory=True
    )

    # Instantiate Model
    model = CRNN(num_classes=vocab_size, in_channels=1, hidden_size=256).to(device)
    total_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"🧠 CRNN Model initialized. Total Trainable Parameters: {total_params:,} (~{total_params * 4 / 1024**2:.2f} MB)")

    # Loss & Optimizer
    criterion = nn.CTCLoss(blank=blank_idx, zero_infinity=True)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs, eta_min=1e-5)

    # Output save directory
    out_dir = Path("runs/ocr") / args.name / "weights"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Save vocab alongside weights
    with open(out_dir.parent / "vocab.json", "w", encoding="utf-8") as f:
        json.dump(vocab_meta, f, ensure_ascii=False, indent=2)

    best_val_acc = 0.0
    print("\n" + "=" * 80)
    print(f"🚀 STARTING CRNN TRAINING: {args.epochs} EPOCHS | BATCH {args.batch_size}")
    print("=" * 80)

    for epoch in range(1, args.epochs + 1):
        t0 = time.time()
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0

        for images, targets_concat, target_lengths, texts in train_loader:
            images = images.to(device)
            targets_concat = targets_concat.to(device)

            optimizer.zero_grad()
            logits = model(images)  # (B, T, Num_Classes)
            log_probs = logits.log_softmax(2).permute(1, 0, 2)  # (T, B, Num_Classes) for PyTorch CTCLoss

            input_lengths = torch.full((images.size(0),), logits.size(1), dtype=torch.long, device=device)
            loss = criterion(log_probs, targets_concat, input_lengths, target_lengths)

            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=5.0)
            optimizer.step()

            train_loss += loss.item() * images.size(0)

            # Measure training exact match accuracy
            decoded = ctc_greedy_decode(logits, idx_to_char, blank_idx)
            for pred_str, gt_str in zip(decoded, texts):
                if pred_str == gt_str:
                    train_correct += 1
                train_total += 1

        scheduler.step()
        train_loss = train_loss / max(1, train_total)
        train_acc = (train_correct / max(1, train_total)) * 100.0

        # Validation Phase
        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        val_char_correct = 0
        val_char_total = 0
        sample_preds = []

        with torch.no_grad():
            for images, targets_concat, target_lengths, texts in val_loader:
                images = images.to(device)
                targets_concat = targets_concat.to(device)

                logits = model(images)
                log_probs = logits.log_softmax(2).permute(1, 0, 2)

                input_lengths = torch.full((images.size(0),), logits.size(1), dtype=torch.long, device=device)
                loss = criterion(log_probs, targets_concat, input_lengths, target_lengths)
                val_loss += loss.item() * images.size(0)

                decoded = ctc_greedy_decode(logits, idx_to_char, blank_idx)
                for pred_str, gt_str in zip(decoded, texts):
                    if pred_str == gt_str:
                        val_correct += 1
                    val_total += 1

                    # Character-level metric
                    matches = sum(1 for c1, c2 in zip(pred_str, gt_str) if c1 == c2)
                    val_char_correct += matches
                    val_char_total += max(len(pred_str), len(gt_str))

                    if len(sample_preds) < 6:
                        sample_preds.append((gt_str, pred_str))

        val_loss = val_loss / max(1, val_total)
        val_acc = (val_correct / max(1, val_total)) * 100.0
        val_char_acc = (val_char_correct / max(1, val_char_total)) * 100.0
        epoch_time = time.time() - t0

        is_best = val_acc > best_val_acc
        if is_best:
            best_val_acc = val_acc
            torch.save({
                "epoch": epoch,
                "model_state_dict": model.state_dict(),
                "vocab_meta": vocab_meta,
                "val_acc": val_acc,
                "val_char_acc": val_char_acc
            }, str(out_dir / "best.pt"))

        torch.save({
            "epoch": epoch,
            "model_state_dict": model.state_dict(),
            "vocab_meta": vocab_meta,
            "val_acc": val_acc
        }, str(out_dir / "last.pt"))

        best_mark = " ⭐ [BEST!]" if is_best else ""
        print(f"Epoch [{epoch:02d}/{args.epochs:02d}] ({epoch_time:.1f}s) | "
              f"Train Loss: {train_loss:.3f}, Acc: {train_acc:.1f}% | "
              f"Val Loss: {val_loss:.3f}, Sequence Acc: {val_acc:.1f}%, Char Acc: {val_char_acc:.1f}%{best_mark}")

        if epoch % 5 == 0 or is_best:
            print("   🔍 Sample Validations [Target -> Predicted]:", 
                  ", ".join([f"'{gt}'->'{p}'" for gt, p in sample_preds[:4]]))

    print("\n" + "=" * 80)
    print(f"🎉 TRAINING COMPLETE! Best Validation Exact-Match Accuracy: {best_val_acc:.2f}%")
    print(f"💾 Best checkpoint saved to: {out_dir / 'best.pt'}")
    print("=" * 80)


if __name__ == "__main__":
    main()
