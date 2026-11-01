import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 1250 <= i <= 1405:
            data = json.loads(line)
            tc = data.get('tool_calls', [])
            for c in tc:
                if c.get('name') in ('write_file', 'edit_file', 'run_command'):
                    print(f"Line {i}: {c.get('name')}")

