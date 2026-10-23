import zipfile
import os
from PIL import Image

os.makedirs("sumolab_media", exist_ok=True)
with zipfile.ZipFile(r"C:\Users\ADMIN\Downloads\vãi ò\SumoLab_SCADA tich hop.pptx", 'r') as z:
    for name in z.namelist():
        if name.startswith("ppt/media/"):
            filename = os.path.basename(name)
            outpath = os.path.join("sumolab_media", filename)
            with open(outpath, "wb") as f:
                f.write(z.read(name))
            if filename.lower().endswith(('.png', '.jpg', '.jpeg')):
                try:
                    with Image.open(outpath) as im:
                        print(f"SumoLab {filename}: {im.size}, format={im.format}")
                except Exception as e:
                    pass
