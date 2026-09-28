import urllib.request
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
headers = {'User-Agent': 'Mozilla/5.0'}

with urllib.request.urlopen(urllib.request.Request('https://sieuthivienthong.com/', headers=headers)) as r:
    html = r.read().decode('utf-8', errors='ignore')

scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.S)
for s in scripts:
    if 'seracharg' in s or 'butt_search' in s:
        print("Script match:")
        print(s)
