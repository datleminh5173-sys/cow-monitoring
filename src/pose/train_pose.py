"""Train a custom cow-pose model."""
import argparse
from ultralytics import YOLO

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--model', default='models/pretrained/yolo26n-pose.pt')
    p.add_argument('--data', default='data/pose/data.yaml')
    p.add_argument('--epochs', type=int, default=150)
    p.add_argument('--imgsz', type=int, default=640)
    p.add_argument('--batch', type=int, default=8)
    p.add_argument('--device', default='0')
    p.add_argument('--workers', type=int, default=8)
    a = p.parse_args()
    YOLO(a.model).train(data=a.data, epochs=a.epochs, imgsz=a.imgsz, batch=a.batch, device=a.device, workers=a.workers)

if __name__ == '__main__':
    main()
