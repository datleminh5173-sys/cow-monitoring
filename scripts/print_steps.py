import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 'OverviewView' in line:
            data = json.loads(line)
            print(f"Line {i}: step={data.get('step_index')}, type={data.get('type')}")

