import json

log_path = r'C:\Users\ADMIN\.gemini\antigravity\brain\6e49215e-4281-4882-88e7-bdf2f1fda462\.system_generated\logs\transcript_full.jsonl'
with open(log_path, 'r', encoding='utf-8') as f:
    for i, line in enumerate(f):
        if 'KpiDonutChart' in line:
            data = json.loads(line)
            for tc in data.get('tool_calls', []):
                print(f"Line {i}: tc={tc.get('name')}")
                if tc.get('name') == 'edit_file':
                    print("  edit_file target starts:", tc.get('args', {}).get('Target', '')[:40])
                if tc.get('name') == 'run_command':
                    cmd = tc.get('args', {}).get('CommandLine', '')
                    if 'OverviewView' in cmd:
                        print("  run_command:", cmd[:80])

