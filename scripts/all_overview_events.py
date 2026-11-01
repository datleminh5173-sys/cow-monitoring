import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        data = json.loads(line)
        for tc in data.get('tool_calls', []):
            if 'OverviewView.tsx' in str(tc.get('args', '')):
                name = tc.get('name')
                print(f"Line {i}: tool={name}")
                if name == 'edit_file':
                    print("  Target start:", repr(tc['args']['Target'][:60]))
                elif name == 'write_file':
                    print("  write_file path:", tc['args'].get('Path'))

