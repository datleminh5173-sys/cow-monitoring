import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

overview_edits = []
with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        data = json.loads(line)
        for tc in data.get('tool_calls', []):
            if tc.get('name') == 'edit_file' and 'OverviewView.tsx' in tc.get('args', {}).get('Path', ''):
                overview_edits.append((i, tc['args']['Target'], tc['args']['Replacement']))

print(f"Total edits to OverviewView.tsx: {len(overview_edits)}")
for idx, (line_no, target, repl) in enumerate(overview_edits):
    print(f"Edit {idx} (log line {line_no}): target len={len(target)}, repl len={len(repl)}")

