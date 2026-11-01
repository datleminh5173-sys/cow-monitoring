import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if i == 1419:  # Tool result of line 1418
            data = json.loads(line)
            content = data.get('content', '')
            print(f"Line {i} content length: {len(content)}")
            print("Start:", content[:200])
            open('scripts/read_1419.txt', 'w', encoding='utf-8').write(content)
            print("Saved scripts/read_1419.txt")

