import urllib.request
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
headers = {'User-Agent': 'Mozilla/5.0'}

for kw in ['ds-2cd1043g2', 'tl-sf1008lp', 'golden-link-cat6', 'cat6-sftp']:
    url = f'https://www.sieuthivienthong.com/tim-kiem.html?keyword={kw}'
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers)) as r:
            html = r.read().decode('utf-8', errors='ignore')
        print(f"=== Search: {kw} ===")
        # search for product blocks
        items = re.findall(r'<div[^>]*class=["\']item[^"\']*["\'][^>]*>(.*?)</div>\s*</div>', html, re.S)
        if not items:
            items = re.findall(r'<div[^>]*class=["\']col-[^"\']*["\'][^>]*>(.*?)</div>', html, re.S)
        
        links = re.findall(r'href=["\'](/[^"\']+\.html)["\']', html)
        for l in set(links):
            if any(k in l.lower() for k in ['camera', 'switch', 'cap-mang', 'day-mang', '1043', 'sf1008', 'golden']):
                print("  https://www.sieuthivienthong.com" + l)
    except Exception as e:
        print("Error:", e)
