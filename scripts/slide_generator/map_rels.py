import zipfile
import xml.etree.ElementTree as ET

with zipfile.ZipFile(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", 'r') as z:
    for idx in range(1, 12):
        rel_name = f"ppt/slides/_rels/slide{idx}.xml.rels"
        if rel_name in z.namelist():
            print(f"\n--- Slide {idx} Relationships ---")
            root = ET.fromstring(z.read(rel_name))
            for child in root:
                rid = child.attrib.get('Id')
                rtype = child.attrib.get('Type').split('/')[-1]
                target = child.attrib.get('Target')
                print(f"  {rid} ({rtype}) -> {target}")
