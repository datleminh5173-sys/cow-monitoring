"""
Real-time Cow Ear Tag Optical Character Recognition (OCR) Engine.
Uses lightweight CRNN (CNN + BiLSTM + CTC) to read numeric ear tags (e.g. 68046, 253420, 10-19)
directly from cropped cow ear tag detections.
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

from pathlib import Path
import cv2
import numpy as np
import torch
import torch.nn as nn


class CRNN(nn.Module):
    """
    CRNN Architecture for sequence character recognition:
    - 7-layer Convolutional Feature Extractor
    - 2-layer Bidirectional LSTM (hidden=256)
    - Fully Connected Projection to CTC Character Vocabulary
    """

    def __init__(self, num_classes: int, in_channels: int = 1, hidden_size: int = 256):
        super().__init__()
        self.num_classes = num_classes

        # CNN Feature Extractor: preserves horizontal sequence length via (2, 1) pooling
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
            dropout=0.2,
        )

        # Linear Classifier Projection to Vocab
        self.fc = nn.Linear(hidden_size * 2, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (Batch, Channels=1, H=32, W=128)
        feats = self.cnn(x)  # (Batch, 512, 1, Seq_len)
        feats = feats.squeeze(2)  # (Batch, 512, Seq_len)
        feats = feats.permute(0, 2, 1)  # (Batch, Seq_len, 512)

        rnn_out, _ = self.rnn(feats)  # (Batch, Seq_len, hidden_size * 2)
        logits = self.fc(rnn_out)  # (Batch, Seq_len, num_classes)
        return logits


class EarTagOCREngine:
    """
    High-Performance Real-time Cow Ear Tag Reader.
    Takes cropped ear tag BGR images from the detection model and outputs decoded text + confidence.
    """

    def __init__(
        self,
        model_path: str | Path | None = None,
        device: str = "auto",
        img_h: int = 32,
        img_w: int = 128,
    ):
        self.img_h = img_h
        self.img_w = img_w
        self.device = self._resolve_device(device)
        self.model: CRNN | None = None
        self.idx_to_char: dict[int, str] = {}
        self.char_to_idx: dict[str, int] = {}
        self.blank_idx: int = 0
        self.model_path: Path | None = None

        self._load_model(model_path)

    def _resolve_device(self, dev: str) -> torch.device:
        if dev == "auto":
            return torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        try:
            return torch.device(dev)
        except Exception:
            return torch.device("cpu")

    def _load_model(self, custom_path: str | Path | None = None) -> None:
        candidates: list[Path] = []
        if custom_path:
            candidates.append(Path(custom_path))

        workspace_root = Path(__file__).resolve().parent.parent.parent
        candidates.extend([
            workspace_root / "models/ocr/crnn_eartag_ocr_best.pt",
            workspace_root / "runs/ocr/train-eartag-ocr-crnn-v1/weights/best.pt",
            Path("models/ocr/crnn_eartag_ocr_best.pt"),
            Path("runs/ocr/train-eartag-ocr-crnn-v1/weights/best.pt"),
        ])

        ckpt_file: Path | None = None
        for c in candidates:
            if c.exists() and c.is_file():
                ckpt_file = c.resolve()
                break

        if ckpt_file is None:
            print(f"⚠️ [EarTagOCREngine] No OCR weights found in candidates: {[str(c) for c in candidates]}")
            return

        try:
            print(f"🏷️ [EarTagOCREngine] Loading Ear Tag OCR Model: {ckpt_file.name} on {self.device}...")
            ckpt = torch.load(str(ckpt_file), map_location=self.device)

            vocab_meta = ckpt.get("vocab_meta", {})
            self.blank_idx = int(vocab_meta.get("blank_idx", 0))
            vocab_size = int(vocab_meta.get("vocab_size", 14))

            # CRITICAL FIX: Ensure integer keys when decoding from JSON-serialized vocab_meta
            raw_idx_to_char = vocab_meta.get("idx_to_char", {})
            self.idx_to_char = {int(k): str(v) for k, v in raw_idx_to_char.items()}
            self.char_to_idx = {str(k): int(v) for k, v in vocab_meta.get("char_to_idx", {}).items()}

            model = CRNN(num_classes=vocab_size, in_channels=1, hidden_size=256)
            model.load_state_dict(ckpt["model_state_dict"])
            model.to(self.device)
            model.eval()

            # Warmup
            dummy = torch.zeros((1, 1, self.img_h, self.img_w), dtype=torch.float32, device=self.device)
            with torch.no_grad():
                _ = model(dummy)

            self.model = model
            self.model_path = ckpt_file
            print(f"✅ [EarTagOCREngine] Ear Tag OCR Engine Ready ({len(self.idx_to_char)} characters in vocab).")
        except Exception as e:
            print(f"❌ [EarTagOCREngine] Error initializing OCR engine: {e}")
            import traceback
            traceback.print_exc()
            self.model = None

    @property
    def is_available(self) -> bool:
        return self.model is not None

    def preprocess_crop(
        self,
        crop: np.ndarray,
        rotation_deg: float = 0.0,
        apply_clahe: bool = True
    ) -> torch.Tensor | None:
        """
        Preprocesses cropped bounding box of ear tag into normalized (1, 1, 32, 128) tensor.
        Supports rotation angle and CLAHE contrast enhancement for tilted ear tags.
        """
        if crop is None or crop.size == 0:
            return None

        h, w = crop.shape[:2]
        if h < 8 or w < 8:
            return None

        # Convert to Grayscale
        if len(crop.shape) == 3 and crop.shape[2] == 3:
            gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        elif len(crop.shape) == 2:
            gray = crop.copy()
        else:
            return None

        # Optional rotation around center to rectify tilted ear tags
        if abs(rotation_deg) > 0.5:
            M = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), rotation_deg, 1.0)
            gray = cv2.warpAffine(gray, M, (w, h), borderMode=cv2.BORDER_REPLICATE)

        # Contrast enhancement (CLAHE) to separate black numbers from colored/dirty plastic tags
        if apply_clahe:
            clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(4, 4))
            gray = clahe.apply(gray)

        # Aspect-ratio preserving resize with right-padding
        target_ratio = self.img_w / self.img_h
        current_ratio = w / max(1, h)

        if current_ratio <= target_ratio:
            new_w = int(self.img_h * current_ratio)
            resized = cv2.resize(gray, (max(1, new_w), self.img_h), interpolation=cv2.INTER_AREA)
            pad_w = self.img_w - new_w
            processed = cv2.copyMakeBorder(resized, 0, 0, 0, pad_w, cv2.BORDER_CONSTANT, value=128)
        else:
            processed = cv2.resize(gray, (self.img_w, self.img_h), interpolation=cv2.INTER_AREA)

        # Normalize to [-1.0, 1.0]
        norm = (processed.astype(np.float32) / 127.5) - 1.0
        tensor_img = torch.from_numpy(norm).unsqueeze(0).unsqueeze(0).to(self.device)  # (1, 1, 32, 128)
        return tensor_img

    def read_tag(self, crop: np.ndarray) -> tuple[str, float]:
        """
        Reads numeric / text ear tag ID from an ear tag bounding box crop with Multi-Angle TTA.
        Handles tilted ear tags (-45° to +45°), shaded ear tags, and overlapping tags.

        Returns:
            (decoded_text, confidence): e.g. ("25", 0.96) or ("", 0.0)
        """
        if self.model is None or crop is None or crop.size == 0:
            return "", 0.0

        h, w = crop.shape[:2]
        if h < 8 or w < 8:
            return "", 0.0

        # Multi-Angle Test-Time Augmentation (TTA)
        # Evaluates candidate rotation angles to auto-align tilted cattle ear tags
        angles = [0.0, -15.0, 15.0, -30.0, 30.0]
        tensors = []
        for ang in angles:
            t = self.preprocess_crop(crop, rotation_deg=ang, apply_clahe=True)
            if t is not None:
                tensors.append(t.squeeze(0))

        if not tensors:
            return "", 0.0

        try:
            batch_tensor = torch.stack(tensors, dim=0)  # (N_angles, 1, 32, 128)
            with torch.no_grad():
                logits = self.model(batch_tensor)  # (N, Seq_Len, Num_Classes)
                probs = torch.softmax(logits, dim=2)
                pred_tokens = torch.argmax(logits, dim=2).cpu().numpy()
                probs_np = probs.cpu().numpy()

            candidates: dict[str, dict[str, float]] = {}

            for b_idx in range(len(tensors)):
                chars: list[str] = []
                char_confs: list[float] = []
                prev_tok = -1

                for step_idx, tok in enumerate(pred_tokens[b_idx]):
                    if tok != self.blank_idx and tok != prev_tok:
                        if tok in self.idx_to_char:
                            chars.append(self.idx_to_char[tok])
                            char_confs.append(float(probs_np[b_idx, step_idx, tok]))
                    prev_tok = tok

                raw_text = "".join(chars).strip()
                clean_text = raw_text.strip(".-: /#")

                # Ear tag must contain at least one digit and min length of 2
                if len(clean_text) < 2 or not any(c.isdigit() for c in clean_text):
                    continue

                avg_conf = float(np.mean(char_confs)) if char_confs else 0.0
                # Angle bonus: upright (0°) is most natural, small tilts are second
                ang = angles[b_idx]
                ang_weight = 1.15 if abs(ang) == 0 else (1.05 if abs(ang) <= 15 else 0.95)

                if clean_text not in candidates:
                    candidates[clean_text] = {
                        "count": 1.0,
                        "max_conf": avg_conf,
                        "score": avg_conf * ang_weight,
                    }
                else:
                    candidates[clean_text]["count"] += 1.0
                    candidates[clean_text]["max_conf"] = max(candidates[clean_text]["max_conf"], avg_conf)
                    candidates[clean_text]["score"] += avg_conf * ang_weight

            if not candidates:
                return "", 0.0

            # Rank candidates by combined consensus score + confidence
            best_text = max(candidates.keys(), key=lambda k: candidates[k]["score"] + (0.2 * len(k)))
            best_conf = candidates[best_text]["max_conf"]

            return best_text, round(best_conf, 2)

        except Exception as e:
            return "", 0.0

    def read_tags_batch(self, crops: list[np.ndarray]) -> list[tuple[str, float]]:
        """Batch reads multiple ear tag crops with high-accuracy multi-angle rotation."""
        if not crops or self.model is None:
            return [("", 0.0) for _ in crops]

        results = []
        for c in crops:
            results.append(self.read_tag(c))
        return results
