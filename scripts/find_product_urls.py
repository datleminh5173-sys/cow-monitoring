import urllib.request
import urllib.parse
import re

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
}

def search_stv(query):
    url = f"https://sieuthivienthong.com/tim-kiem.html?keyword={urllib.parse.quote(query)}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
            links = re.findall(r'href=["\']([^"\']*\.html)["\']', html)
            print(f"=== Query STV: {query} ===")
            seen = set()
            for l in links:
                if any(k in l.lower() for k in ['camera', 'switch', 'cat6', 'day-mang', 'hikvision', 'tp-link', 'sf1008lp', '1043g2']):
                    if l not in seen and not l.startswith('javascript:'):
                        seen.add(l)
                        if not l.startswith('http'):
                            l = 'https://sieuthivienthong.com/' + l.lstrip('/')
                        print("  Found:", l)
    except Exception as e:
        print("Error:", e)

def search_ttg(query):
    url = f"https://ttgshop.vn/search?q={urllib.parse.quote(query)}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
            links = re.findall(r'href=["\']([^"\']*(?:hiksemi|ssd|wave)[^"\']*)["\']', html, re.I)
            print(f"=== Query TTG: {query} ===")
            seen = set()
            for l in links:
                if l not in seen:
                    seen.add(l)
                    if not l.startswith('http'):
                        l = 'https://ttgshop.vn/' + l.lstrip('/')
                    print("  Found:", l)
    except Exception as e:
        print("Error:", e)

if __name__ == '__main__':
    search_stv('DS-2CD1043G2-LIUF')
    search_stv('TL-SF1008LP')
    search_stv('Golden Link Cat6')
    search_ttg('hiksemi wave 1tb')
