import os
import json
import yt_dlp

OUTPUT_DIR = r"D:\cow-monitoring\data\test_lameness_videos"
os.makedirs(OUTPUT_DIR, exist_ok=True)

queries = [
    ("ytsearch6:cow locomotion score lameness", "Locomotion Score Standard"),
    ("ytsearch6:lame cow walking locomotion score", "Lame Cow Walking"),
    ("ytsearch6:dairy cow mobility scoring lameness", "Mobility Scoring"),
    ("ytsearch6:dairy cow severe lameness limp", "Severe Lameness Limp"),
    ("ytsearch6:hoof trimmer lame cow walking", "Hoof Trimming Lame Walk"),
    ("ytsearch6:cattle lameness detection video", "Lameness Detection")
]

print(f"Searching and downloading videos to {OUTPUT_DIR}...")

ydl_search_opts = {
    'quiet': True,
    'extract_flat': True,
}

candidate_videos = {}

with yt_dlp.YoutubeDL(ydl_search_opts) as ydl:
    for q, tag in queries:
        try:
            print(f"Searching: {q}")
            res = ydl.extract_info(q, download=False)
            if not res or 'entries' not in res:
                continue
            for entry in res['entries']:
                if not entry:
                    continue
                v_id = entry.get('id')
                v_title = entry.get('title')
                v_duration = entry.get('duration')
                v_url = entry.get('url') or f"https://www.youtube.com/watch?v={v_id}"
                
                # Filter reasonable duration (10s to 10 mins)
                if v_duration and (v_duration < 10 or v_duration > 600):
                    continue
                    
                if v_id and v_id not in candidate_videos:
                    candidate_videos[v_id] = {
                        'id': v_id,
                        'title': v_title,
                        'duration': v_duration,
                        'url': v_url,
                        'tag': tag
                    }
        except Exception as e:
            print(f"Error searching {q}: {e}")

print(f"Found {len(candidate_videos)} candidates.")

# Select top 20 distinct videos
selected_videos = list(candidate_videos.values())[:20]

print(f"Selected {len(selected_videos)} videos for download.")

download_results = []

ydl_download_opts = {
    'format': 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best[height<=720]/best',
    'outtmpl': os.path.join(OUTPUT_DIR, '%(autonumber)02d_%(id)s_%(title).50s.%(ext)s'),
    'quiet': False,
    'no_warnings': True,
    'ignoreerrors': True,
    # Download at most 2 minutes per video if it's long, or full video
}

success_count = 0
for idx, v in enumerate(selected_videos, 1):
    print(f"\n[{idx}/{len(selected_videos)}] Downloading: {v['title']} ({v['url']})")
    try:
        custom_opts = dict(ydl_download_opts)
        custom_opts['outtmpl'] = os.path.join(OUTPUT_DIR, f"lameness_test_{idx:02d}_%(id)s.%(ext)s")
        with yt_dlp.YoutubeDL(custom_opts) as ydl:
            ret = ydl.download([v['url']])
            if ret == 0:
                success_count += 1
                v['status'] = 'downloaded'
            else:
                v['status'] = 'failed'
    except Exception as e:
        print(f"Failed to download {v['id']}: {e}")
        v['status'] = f'error: {e}'
    download_results.append(v)

# Save metadata
meta_path = os.path.join(OUTPUT_DIR, "dataset_metadata.json")
with open(meta_path, "w", encoding="utf-8") as f:
    json.dump(download_results, f, ensure_ascii=False, indent=2)

print(f"\n==========================================")
print(f"Successfully downloaded {success_count}/{len(selected_videos)} videos.")
print(f"Saved metadata to: {meta_path}")
print(f"==========================================")
