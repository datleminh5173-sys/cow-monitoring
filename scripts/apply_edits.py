import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'

overview_edits = []
with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        data = json.loads(line)
        for tc in data.get('tool_calls', []):
            if tc.get('name') == 'edit_file' and 'OverviewView.tsx' in tc.get('args', {}).get('Path', ''):
                overview_edits.append((i, tc['args']['Target'], tc['args']['Replacement']))

p = 'web/src/components/OverviewView.tsx'
content = open(p, 'r', encoding='utf-8').read().replace('\r\n', '\n')

for idx in [0, 1]:
    line_no, target, repl = overview_edits[idx]
    target_clean = target.replace('\r\n', '\n')
    repl_clean = repl.replace('\r\n', '\n')
    if target_clean in content:
        content = content.replace(target_clean, repl_clean, 1)
        print(f"Applied Edit {idx} (log line {line_no})")
    else:
        print(f"Failed to find target for Edit {idx}")

open(p, 'w', encoding='utf-8').write(content)
print("OverviewView.tsx updated with Donut charts and Barn Manager!")
