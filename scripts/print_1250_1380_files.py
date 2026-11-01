import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i in range(1250, 1380):
        line = f.readline()

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 1250 <= i <= 1380:
            data = json.loads(line)
            for c in data.get('tool_calls', []):
                if c.get('name') in ('write_file', 'edit_file'):
                    print(f"Line {i}: {c.get('name')} -> {c.get('args', {}).get('Path')}")

