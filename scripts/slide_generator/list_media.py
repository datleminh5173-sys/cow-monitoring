import zipfile
import os

with zipfile.ZipFile(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", 'r') as z:
    for name in z.namelist():
        if name.startswith("ppt/media/"):
            info = z.getinfo(name)
            print(f"{name}: {info.file_size} bytes")
