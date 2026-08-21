"""Entry point for Cow Monitoring Live Stream Server (Senior Modular Architecture)."""

import argparse
import sys
from pathlib import Path

# Add workspace to python path
ws_root = Path(__file__).resolve().parents[1]
if str(ws_root) not in sys.path:
    sys.path.insert(0, str(ws_root))

from src.live_stream.server import run_server

def main():
    parser = argparse.ArgumentParser(description="Cow Monitoring Live Stream Server")
    parser.add_argument("--port", type=int, default=8090, help="Web server port")
    parser.add_argument("--device", default="0", help="CUDA device")
    args = parser.parse_args()

    run_server(port=args.port, device=args.device)

if __name__ == "__main__":
    main()

