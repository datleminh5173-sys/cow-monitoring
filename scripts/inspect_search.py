import urllib.request
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
headers = {'User-Agent': 'Mozilla/5.0'}

with urllib.request.urlopen(urllib.request.Request('https://sieuthivienthong.com/', headers=headers)) as r:
    html = r.read().decode('utf-8', errors='ignore')

forms = re.findall(r'<form[^>]*>(.*?)</form>', html, re.S)
for f in forms:
    if 'tim' in f or 'search' in f or 'keyword' in f:
        print("Form content:")
        print(f)
