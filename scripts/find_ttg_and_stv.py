import urllib.request
import re

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

print("=== Checking TTG Shop ===")
url_ttg = 'https://ttgshop.vn/o-cung-ssd-hiksemi-wave-512gb-m-2-2280-pcie-gen3-x4'
req = urllib.request.Request(url_ttg, headers=headers)
with urllib.request.urlopen(req, timeout=10) as r:
    html = r.read().decode('utf-8', errors='ignore')

links = re.findall(r'href=["\']([^"\']*)["\']', html)
for l in set(links):
    if any(k in l.lower() for k in ['hiksemi', 'wave', '1tb', 'o-cung']):
        print("TTG link:", l)

# Let's also check category /o-cung-ssd-hdd
cat_url = 'https://ttgshop.vn/o-cung-ssd-hdd'
try:
    req_cat = urllib.request.Request(cat_url, headers=headers)
    with urllib.request.urlopen(req_cat, timeout=10) as r:
        html_cat = r.read().decode('utf-8', errors='ignore')
    links_cat = re.findall(r'href=["\']([^"\']*)["\']', html_cat)
    for l in set(links_cat):
        if 'hiksemi' in l.lower() or 'wave' in l.lower():
            print("TTG Category link:", l)
except Exception as e:
    print("Cat error:", e)
