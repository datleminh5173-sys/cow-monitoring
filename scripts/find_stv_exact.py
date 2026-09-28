import urllib.request
import urllib.parse
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

def find_stv_product(keyword):
    url = f"https://sieuthivienthong.com/tim-kiem.html?keyword={urllib.parse.quote(keyword)}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as r:
        html = r.read().decode('utf-8', errors='ignore')
    
    # In sieuthivienthong, products have pattern like <a href="product-slug-id.html" title="...">...</a>
    matches = re.findall(r'<a\s+[^>]*href=["\']([^"\']+\.html)["\'][^>]*title=["\']([^"\']*)["\']', html)
    if not matches:
        matches = re.findall(r'<a\s+[^>]*title=["\']([^"\']*)["\'][^>]*href=["\']([^"\']+\.html)["\']', html)
        matches = [(m[1], m[0]) for m in matches]
    
    print(f"=== Results for: {keyword} ===")
    seen = set()
    for link, title in matches:
        if link not in seen and not link.startswith(('http://', 'https://')):
            link = "https://sieuthivienthong.com/" + link.lstrip('/')
        if link not in seen:
            seen.add(link)
            print(f"  Title: {title}\n  Link:  {link}\n")

find_stv_product("DS-2CD1043G2-LIUF")
find_stv_product("TL-SF1008LP")
find_stv_product("SFTP Cat6 Golden Link")
