$ErrorActionPreference = "Stop"
$outDir = "D:\DU_AN_DAT\cow-monitoring\presentation-app\public\media"
$videos = @(
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\upload_1789455845_Domestic_cows_Bovinae.mp4"; out="demo_box.mp4"; ss="00:00:15" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\upload_1789455993_lameness_test_06_S1LolqPbrIg.mp4"; out="demo_pose.mp4"; ss="00:00:10" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\pipeline\realtime_anti_jump\v8_1_test_calves_feed.mp4"; out="demo_depth.mp4"; ss="00:00:05" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\upload_1789445795_synthetic_eartag_test.mp4"; out="demo_eartag.mp4"; ss="00:00:02" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\upload_1789455636_Calf_suckling_at_a_meadow_near_V.mp4"; out="demo_seg.mp4"; ss="00:00:12" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\upload_1789455883_lameness_test_09_Xo_WQwb2rC0.mp4"; out="demo_4in1.mp4"; ss="00:00:20" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\runs\detect_demo_test\709.mp4"; out="demo_behavior.mp4"; ss="00:00:02" },
  @{ in="D:\DU_AN_DAT\cow-monitoring\scratch\goke_ref_extract\ppt\media\media40.mp4"; out="demo_tracking.mp4"; ss="00:00:06" }
)

foreach ($v in $videos) {
  if (Test-Path $v.in) {
      Write-Host "Processing $($v.out)..."
      ffmpeg -y -ss $v.ss -i $v.in -t 6 -c:v libx264 -preset ultrafast -crf 28 -an "$outDir\$($v.out)"
  } else {
      Write-Host "Missing $($v.in)"
  }
}

# Copy charts
Copy-Item "D:\DU_AN_DAT\cow-monitoring\runs\behavior\train-cow-behavior-v1-yolo26s-2\results.png" -Destination "$outDir\chart_results.png" -Force
Copy-Item "D:\DU_AN_DAT\cow-monitoring\runs\behavior\train-cow-behavior-v1-yolo26s-2\confusion_matrix.png" -Destination "$outDir\chart_cm.png" -Force
Copy-Item "D:\DU_AN_DAT\cow-monitoring\runs\behavior\train-cow-behavior-v1-yolo26s-2\BoxF1_curve.png" -Destination "$outDir\chart_f1.png" -Force
Copy-Item "D:\DU_AN_DAT\cow-monitoring\runs\behavior\train-cow-behavior-v1-yolo26s-2\BoxPR_curve.png" -Destination "$outDir\chart_pr.png" -Force
