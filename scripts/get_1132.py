import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if i == 1132:
            data = json.loads(line)
            for tc in data.get('tool_calls', []):
                open('.tmp_patch_overview.cjs', 'w', encoding='utf-8').write(tc['args']['Content'])
                print("Wrote .tmp_patch_overview.cjs!")
