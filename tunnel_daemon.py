import subprocess
import os
import re
import sys

ROOT_DIR = r"D:\DU_AN_DAT\cow-monitoring"
CLOUDFLARED = os.path.join(ROOT_DIR, "cloudflared.exe")
URL_FILE = os.path.join(ROOT_DIR, "public_tunnel_url.txt")
PID_FILE = os.path.join(ROOT_DIR, "tunnel_pid.txt")

# Xoa file URL cu
if os.path.exists(URL_FILE):
    try:
        os.remove(URL_FILE)
    except Exception:
        pass

# Khoi chay cloudflared tunnel
proc = subprocess.Popen(
    [CLOUDFLARED, "tunnel", "--url", "http://127.0.0.1:5174"],
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1
)

try:
    with open(PID_FILE, "w", encoding="utf-8") as f:
        f.write(str(proc.pid))
except Exception:
    pass

url_found = False
for line in iter(proc.stdout.readline, ""):
    if not url_found:
        match = re.search(r"https://[a-zA-Z0-9-]+\.trycloudflare\.com", line)
        if match:
            url_found = True
            with open(URL_FILE, "w", encoding="utf-8") as f:
                f.write(match.group(0))
                f.flush()

proc.wait()
