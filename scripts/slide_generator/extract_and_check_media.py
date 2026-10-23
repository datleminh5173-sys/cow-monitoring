import zipfile
import os
from PIL import Image

os.makedirs("extracted_media", exist_ok=True)
with zipfile.ZipFile(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", 'r') as z:
    for name in z.namelist():
        if name.startswith("ppt/media/"):
            filename = os.path.basename(name)
            outpath = os.path.join("extracted_media", filename)
            with open(outpath, "wb") as f:
                f.write(z.read(name))
            if filename.lower().endswith(('.png', '.jpg', '.jpeg')):
                try:
                    with Image.open(outpath) as im:
                        print(f"{filename}: {im.size}, format={im.format}, mode={im.mode}")
                except Exception as e:
                    print(f"{filename}: error {e}")
            else:
                print(f"{filename}: non-image file, size={os.path.getsize(outpath)} bytes")
