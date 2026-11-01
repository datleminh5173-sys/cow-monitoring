import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if i in (1174, 1175, 1176):
            data = json.loads(line)
            print(f"=== Line {i} ===")
            print(data.get('content'))

