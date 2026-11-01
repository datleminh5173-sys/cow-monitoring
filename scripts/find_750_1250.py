import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 750 <= i <= 1250:
            if 'OverviewView.tsx' in line and ('edit_file' in line or 'write_file' in line or 'run_command' in line):
                data = json.loads(line)
                for c in data.get('tool_calls', []):
                    name = c.get('name')
                    path = c.get('args', {}).get('Path') or c.get('args', {}).get('CommandLine', '')[:40]
                    print(f"Line {i}: {name} -> {path}")

