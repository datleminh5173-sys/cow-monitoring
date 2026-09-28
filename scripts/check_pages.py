import urllib.request
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
headers = {'User-Agent': 'Mozilla/5.0'}

def check_page(url, filter_word):
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            html = r.read().decode('utf-8', errors='ignore')
        # find links with title
        links = re.findall(r'<a\s+[^>]*href=["\'](/[^"\']+\.html)["\'][^>]*title=["\']([^"\']*)["\']', html)
        print(f"=== Page: {url} ===")
        for l, t in links:
            if filter_word.lower() in t.lower() or filter_word.lower() in l.lower():
                print(f"  https://www.sieuthivienthong.com{l}  -->  {t}")
    except Exception as e:
        print("Error:", e)

check_page("https://www.sieuthivienthong.com/cap-mang-golden-link.html", "cat6")
check_page("https://www.sieuthivienthong.com/camera-ip-hikvision.html", "1043")
