import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 'barnStore' in line and 'OverviewView' in line:
            data = json.loads(line)
            for tc in data.get('tool_calls', []):
                print(f"Line {i}: tc={tc.get('name')}")
                if tc.get('name') == 'edit_file':
                    print("  Target:", tc['args'].get('Target')[:50])
                    print("  Replacement:", tc['args'].get('Replacement')[:50])

