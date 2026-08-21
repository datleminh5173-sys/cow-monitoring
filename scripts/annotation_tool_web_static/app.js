const KEYPOINT_NAMES = [
  "0: head_top",
  "1: neck",
  "2: spine",
  "3: right_front_root",
  "4: right_front_knee",
  "5: right_front_hoof",
  "6: left_front_root",
  "7: left_front_knee",
  "8: left_front_hoof",
  "9: coccyx",
  "10: right_hind_root",
  "11: right_hind_knee",
  "12: right_hind_hoof",
  "13: left_hind_root",
  "14: left_hind_knee",
  "15: left_hind_hoof"
];

const KEYPOINT_NAMES_VIETNAMESE = [
  "Đỉnh Đầu",                 // 0
  "Cổ",                       // 1
  "Vai / Lưng",               // 2
  "Chân trước Phải (Gốc)",     // 3
  "Chân trước Phải (Gối)",    // 4
  "Chân trước Phải (Móng)",   // 5
  "Chân trước Trái (Gốc)",    // 6
  "Chân trước Trái (Gối)",   // 7
  "Chân trước Trái (Móng)",  // 8
  "Mông / Xương cụt",         // 9
  "Chân sau Phải (Gốc)",      // 10
  "Chân sau Phải (Gối)",     // 11
  "Chân sau Phải (Móng)",    // 12
  "Chân sau Trái (Gốc)",       // 13
  "Chân sau Trái (Gối)",      // 14
  "Chân sau Trái (Móng)"      // 15
];

const KEYPOINT_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#10b981", "#14b8a6", "#3b82f6", "#2563eb",
  "#8b5cf6", "#f59e0b", "#06b6d4", "#ea580c",
  "#dc2626", "#a855f7", "#475569", "#ec4899"
];

const SKELETON_CONNECTIONS = [
  [0, 1], [1, 2], [2, 9],       // Trunk: Head (0) -> Neck (1) -> Spine (2) -> Coccyx (9)
  [2, 3], [3, 4], [4, 5],       // Front Right Leg: Spine (2) -> Root (3) -> Knee (4) -> Hoof (5)
  [2, 6], [6, 7], [7, 8],       // Front Left Leg: Spine (2) -> Root (6) -> Knee (7) -> Hoof (8)
  [9, 10], [10, 11], [11, 12],  // Hind Right Leg: Coccyx (9) -> Root (10) -> Knee (11) -> Hoof (12)
  [9, 13], [13, 14], [14, 15]   // Hind Left Leg: Coccyx (9) -> Root (13) -> Knee (14) -> Hoof (15)
];

// Logical Cycle Order for S key (Đầu 0 -> Cổ 1 -> Vai 2 -> Mông 9 -> Chân trước Phải 3..5 -> Chân trước Trái 6..8 -> Chân sau Phải 10..12 -> Chân sau Trái 13..15)
const LOGICAL_KEYPOINT_CYCLE_ORDER = [
  0,  // 0: head_top (Đầu)
  1,  // 1: neck (Cổ)
  2,  // 2: spine (Vai / Sống lưng)
  9,  // 9: coccyx (Mông / Xương cụt)
  3,  // 3: right_front_root
  4,  // 4: right_front_knee
  5,  // 5: right_front_hoof
  6,  // 6: left_front_root
  7,  // 7: left_front_knee
  8,  // 8: left_front_hoof
  10, // 10: right_hind_root
  11, // 11: right_hind_knee
  12, // 12: right_hind_hoof
  13, // 13: left_hind_root
  14, // 14: left_hind_knee
  15  // 15: left_hind_hoof
];

// App State
let appState = {
  dataset: "hard_poses_review",
  split: "all",
  filter: "all",
  sort: "interleaved",
  images: [],
  filteredImages: [],
  currentIndex: -1,
  currentImageObj: null,

  // Multi-Instance Support (Multiple cows per image)
  instances: [createEmptyInstance()],
  activeInstanceIndex: 0,
  selectedKptIndex: 0,
  historyStack: [],

  // History tracking for visited & last worked images
  lastWorkedPath: localStorage.getItem("cow_annotator_last_worked_path") || null,
  visitedImagesHistory: [],

  // Canvas Viewport State
  scale: 1,
  panX: 0,
  panY: 0,
  isPanning: false,
  startPanX: 0,
  startPanY: 0,
  isDraggingKpt: false,
  dragKptIndex: -1,
  mouseCanvasX: 0,
  mouseCanvasY: 0,
  isMouseOverCanvas: false,

  // Options
  showSkeleton: true,
  showLabels: true,
  showBbox: true,
  autoSave: true,
  isDirty: false,
  autoNextKpt: false,
  batchMode: false,
  annotationSource: "human"
};

const DATASET_SPLITS = {
  hard_poses_review: [
    { value: "all", label: "Tất cả (1,350 ảnh)" },
    { value: "bo_dung_doc", label: "1. Bò đứng (413 ảnh)" },
    { value: "bo_nam", label: "2. Bò nằm (562 ảnh)" },
    { value: "tu_the_phuc_tap_occluded", label: "3. Tư thế phức tạp (375 ảnh)" }
  ],
  stage1_v7: [
    { value: "val", label: "Val (2,246 ảnh - AI V7 đã chấm)" },
    { value: "train", label: "Train (19,508 ảnh)" },
    { value: "test", label: "Test (2,372 ảnh)" },
    { value: "all", label: "Tất cả (24,126 ảnh)" }
  ],
  stage3_livestock18: [
    { value: "all", label: "Tất cả (888 ảnh - Livestock)" },
    { value: "train", label: "Train (670 ảnh)" },
    { value: "val", label: "Val (131 ảnh)" },
    { value: "test", label: "Test (87 ảnh)" }
  ],
  stage3_ap10k: [
    { value: "all", label: "Tất cả (200 ảnh - AP-10K)" },
    { value: "train", label: "Train (140 ảnh)" },
    { value: "val", label: "Val (20 ảnh)" },
    { value: "test", label: "Test (40 ảnh)" }
  ],
  stage3_animalpose: [
    { value: "all", label: "Tất cả (199 ảnh - AnimalPose)" },
    { value: "train", label: "Train (151 ảnh)" },
    { value: "val", label: "Val (29 ảnh)" },
    { value: "test", label: "Test (19 ảnh)" }
  ],
  stage3_8calves_pm: [
    { value: "all", label: "Tất cả (365 ảnh - PMFeed)" },
    { value: "pmfeed", label: "PMFeed (365 ảnh)" }
  ],
  stage3_8calves_am: [
    { value: "all", label: "Tất cả (500 ảnh - AMFeed)" },
    { value: "amfeed", label: "AMFeed (500 ảnh)" }
  ],
  xgain_pasture: [
    { value: "all", label: "Tất cả (1,662 ảnh - X-Gain Pasture)" },
    { value: "47252320-743c-11ee-82cf-8984dd374f4a", label: "Cam 04 (524 ảnh)" },
    { value: "fb117020-53c9-11ee-ab81-6dbbe3791c0b", label: "Cam 10 (346 ảnh)" },
    { value: "e1d978d0-7275-11ee-b5a6-d3e47629944e", label: "Cam 09 (211 ảnh)" },
    { value: "d492a7e0-6e89-11ee-b0e3-d74618e11eb9", label: "Cam 08 (176 ảnh)" },
    { value: "cc5473d0-53ca-11ee-b7d8-c52a03155fa6", label: "Cam 06 (153 ảnh)" },
    { value: "35248710-7176-11ee-94b0-d5eb00945fca", label: "Cam 03 (80 ảnh)" },
    { value: "2351d4a0-4c89-11ee-8857-1583b5f727b2", label: "Cam 02 (60 ảnh)" },
    { value: "a2792500-6e88-11ee-b0e3-d74618e11eb9", label: "Cam 05 (51 ảnh)" },
    { value: "d3415010-6e86-11ee-8447-6fefd69b8dcb", label: "Cam 07 (48 ảnh)" },
    { value: "0336cc60-6e86-11ee-adf1-1d25dc60b44f", label: "Cam 01 (13 ảnh)" }
  ]
};


function updateSplitDropdownOptions() {
  const splitSelect = document.getElementById("split-select");
  if (!splitSelect) return;
  
  const options = DATASET_SPLITS[appState.dataset] || DATASET_SPLITS.hard_poses_review;
  splitSelect.innerHTML = "";
  
  options.forEach(opt => {
    const el = document.createElement("option");
    el.value = opt.value;
    el.textContent = opt.label;
    splitSelect.appendChild(el);
  });

  if (!options.some(o => o.value === appState.split)) {
    appState.split = options[0].value;
  }
  splitSelect.value = appState.split;
}


function pushHistoryState() {
  appState.isDirty = true;
  appState.annotationSource = "human";
  if (!appState.historyStack) appState.historyStack = [];
  const snapshot = JSON.stringify(appState.instances);
  appState.historyStack.push(snapshot);
  if (appState.historyStack.length > 40) appState.historyStack.shift();

  if (appState.currentIndex >= 0 && appState.filteredImages[appState.currentIndex]) {
    const curPath = appState.filteredImages[appState.currentIndex].path;
    appState.lastWorkedPath = curPath;
    localStorage.setItem("cow_annotator_last_worked_path", curPath);
  }
}

function undoAction() {
  if (!appState.historyStack || appState.historyStack.length === 0) {
    showToast("Không có thao tác nào để hoàn tác (Undo)", "info");
    return;
  }
  const prevSnapshot = appState.historyStack.pop();
  appState.instances = JSON.parse(prevSnapshot);
  if (appState.activeInstanceIndex >= appState.instances.length) {
    appState.activeInstanceIndex = Math.max(0, appState.instances.length - 1);
  }
  renderInstanceTabs();
  renderKeypointPalette();
  drawCanvas();
  showToast("↺ Đã hoàn tác bước vừa rồi (Ctrl+Z)", "success");
}

function createEmptyInstance() {
  return {
    bbox: [0.5, 0.5, 0.8, 0.8],
    keypoints: Array.from({ length: 16 }, () => ({ x: 0, y: 0, v: 0 }))
  };
}

function getActiveInstance() {
  if (appState.instances.length === 0) {
    appState.instances.push(createEmptyInstance());
    appState.activeInstanceIndex = 0;
  }
  return appState.instances[appState.activeInstanceIndex];
}

// DOM Elements
const canvas = document.getElementById("annotation-canvas");
const ctx = canvas.getContext("2d");
const canvasContainer = document.getElementById("canvas-container");
const loadingOverlay = document.getElementById("canvas-loading");
const imageListEl = document.getElementById("image-list");
const currentImageNameEl = document.getElementById("current-image-name");
const keypointListEl = document.getElementById("keypoint-list");
const instanceListEl = document.getElementById("instance-list");

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  const savedDataset = localStorage.getItem("cow_annotator_dataset");
  const savedSplit = localStorage.getItem("cow_annotator_split");
  const savedFilter = localStorage.getItem("cow_annotator_filter");
  const savedSort = localStorage.getItem("cow_annotator_sort");
  const savedAutoSave = localStorage.getItem("cow_annotator_auto_save");
  const savedAutoNext = localStorage.getItem("cow_annotator_auto_next");
  const savedBatch = localStorage.getItem("cow_annotator_batch_mode");

  if (savedDataset) {
    appState.dataset = savedDataset;
    const datasetSelect = document.getElementById("dataset-select");
    if (datasetSelect) datasetSelect.value = savedDataset;
  }
  
  updateSplitDropdownOptions();

  if (savedSplit) {
    appState.split = savedSplit;
    const splitSelect = document.getElementById("split-select");
    if (splitSelect) splitSelect.value = savedSplit;
  }
  if (savedFilter) {
    appState.filter = savedFilter;
    document.getElementById("filter-select").value = savedFilter;
  }
  if (savedSort) {
    appState.sort = savedSort;
    const sortSelect = document.getElementById("sort-select");
    if (sortSelect) sortSelect.value = savedSort;
  }
  if (savedAutoSave !== null) {
    appState.autoSave = (savedAutoSave === "true");
    const chkAutoSave = document.getElementById("chk-auto-save");
    if (chkAutoSave) chkAutoSave.checked = appState.autoSave;
  }
  if (savedAutoNext !== null) {
    appState.autoNextKpt = (savedAutoNext === "true");
    document.getElementById("chk-auto-next").checked = appState.autoNextKpt;
  }
  if (savedBatch !== null) {
    appState.batchMode = (savedBatch === "true");
    document.getElementById("chk-batch-mode").checked = appState.batchMode;
  }

  setupEventListeners();
  renderInstanceTabs();
  renderKeypointPalette();
  fetchImages();
});

// Setup Listeners
function setupEventListeners() {
  const datasetSelect = document.getElementById("dataset-select");
  if (datasetSelect) {
    datasetSelect.addEventListener("change", async (e) => {
      if (appState.autoSave && appState.isDirty && appState.currentIndex >= 0) {
        await saveAnnotation({ silent: true });
      }
      appState.dataset = e.target.value;
      localStorage.setItem("cow_annotator_dataset", e.target.value);
      const defaultSplit = e.target.value === "stage1_v7" ? "val" : "all";
      appState.split = defaultSplit;
      localStorage.setItem("cow_annotator_split", defaultSplit);
      updateSplitDropdownOptions();
      fetchImages(true);

    });
  }

  document.getElementById("split-select").addEventListener("change", async (e) => {
    if (appState.autoSave && appState.isDirty && appState.currentIndex >= 0) {
      await saveAnnotation({ silent: true });
    }
    appState.split = e.target.value;
    localStorage.setItem("cow_annotator_split", e.target.value);
    fetchImages(true);
  });

  document.getElementById("filter-select").addEventListener("change", (e) => {
    appState.filter = e.target.value;
    localStorage.setItem("cow_annotator_filter", e.target.value);
    applyFilter();
  });

  const sortSelect = document.getElementById("sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      appState.sort = e.target.value;
      localStorage.setItem("cow_annotator_sort", e.target.value);
      fetchImages(true);
    });
  }

  document.getElementById("search-input").addEventListener("input", () => {
    applyFilter();
  });

  const jumpInput = document.getElementById("jump-stt-input");
  if (jumpInput) {
    jumpInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const val = parseInt(e.target.value, 10);
        if (!isNaN(val) && val >= 1 && val <= appState.filteredImages.length) {
          loadImageAtIndex(val - 1);
          showToast(`🎯 Đã nhảy tới Ảnh #${val.toLocaleString()}`, "info");
        } else {
          showToast(`Vui lòng nhập số từ 1 đến ${appState.filteredImages.length.toLocaleString()}`, "error");
        }
      }
    });
  }

  // Buttons
  document.getElementById("btn-prev").addEventListener("click", prevImage);
  document.getElementById("btn-next").addEventListener("click", nextImage);
  document.getElementById("btn-save").addEventListener("click", saveAnnotation);
  document.getElementById("btn-auto-predict").addEventListener("click", autoPredict);

  const btnDailyStats = document.getElementById("btn-daily-stats");
  if (btnDailyStats) {
    btnDailyStats.addEventListener("click", openDailyStatsModal);
  }
  const btnCloseStats = document.getElementById("btn-close-modal-stats");
  if (btnCloseStats) {
    btnCloseStats.addEventListener("click", closeDailyStatsModal);
  }
  const modalDailyStats = document.getElementById("modal-daily-stats");
  if (modalDailyStats) {
    modalDailyStats.addEventListener("click", (e) => {
      if (e.target === modalDailyStats) closeDailyStatsModal();
    });
  }

  const btnBackLastWorked = document.getElementById("btn-back-last-worked");
  if (btnBackLastWorked) {
    btnBackLastWorked.addEventListener("click", goToLastWorkedOrUnfinishedImage);
  }
  const btnBackLastWorkedCanvas = document.getElementById("btn-back-last-worked-canvas");
  if (btnBackLastWorkedCanvas) {
    btnBackLastWorkedCanvas.addEventListener("click", goToLastWorkedOrUnfinishedImage);
  }

  const btnClearAI = document.getElementById("btn-clear-ai");
  if (btnClearAI) {
    btnClearAI.addEventListener("click", clearAIPoints);
  }

  // Multi-Instance Buttons
  document.getElementById("btn-add-instance").addEventListener("click", addCowInstance);
  document.getElementById("btn-delete-instance").addEventListener("click", deleteCowInstance);

  const btnNextCow = document.getElementById("btn-next-cow-zoom");
  if (btnNextCow) {
    btnNextCow.addEventListener("click", () => {
      if (appState.instances.length > 0) {
        const nextCowIdx = (appState.activeInstanceIndex + 1) % appState.instances.length;
        zoomToCowInstance(nextCowIdx);
        showToast(`🎯 Con bò #${nextCowIdx + 1}/${appState.instances.length} - Zoom cận cảnh (Point [0] Đỉnh Đầu)`, "info");
      }
    });
  }

  const btnPrevCow = document.getElementById("btn-prev-cow-zoom");
  if (btnPrevCow) {
    btnPrevCow.addEventListener("click", () => {
      if (appState.instances.length > 0) {
        const prevCowIdx = (appState.activeInstanceIndex - 1 + appState.instances.length) % appState.instances.length;
        zoomToCowInstance(prevCowIdx);
        showToast(`🎯 Con bò #${prevCowIdx + 1}/${appState.instances.length} - Zoom cận cảnh (Point [0] Đỉnh Đầu)`, "info");
      }
    });
  }

  // Zoom Controls
  document.getElementById("btn-zoom-in").addEventListener("click", () => zoomCanvas(1.2));
  document.getElementById("btn-zoom-out").addEventListener("click", () => zoomCanvas(0.8));
  document.getElementById("btn-zoom-reset").addEventListener("click", resetCanvasView);

  // Visibility buttons
  document.getElementById("btn-vis-2").addEventListener("click", () => setVisibility(2));
  document.getElementById("btn-vis-1").addEventListener("click", () => setVisibility(1));
  document.getElementById("btn-vis-0").addEventListener("click", () => setVisibility(0));

  // Toggles
  const chkAutoSave = document.getElementById("chk-auto-save");
  if (chkAutoSave) {
    chkAutoSave.addEventListener("change", (e) => {
      appState.autoSave = e.target.checked;
      localStorage.setItem("cow_annotator_auto_save", e.target.checked);
      showToast(e.target.checked ? "💾 Đã BẬT Tự động lưu khi qua ảnh" : "Đã TẮT Tự động lưu khi qua ảnh", "info");
    });
  }
  document.getElementById("chk-batch-mode").addEventListener("change", (e) => {
    appState.batchMode = e.target.checked;
    localStorage.setItem("cow_annotator_batch_mode", e.target.checked);
    showToast(e.target.checked ? "🔥 Đã BẬT Chấm hàng loạt (Nhiều bò cùng 1 điểm)" : "Đã TẮT Chấm hàng loạt", "info");
  });
  document.getElementById("chk-auto-next").addEventListener("change", (e) => {
    appState.autoNextKpt = e.target.checked;
    localStorage.setItem("cow_annotator_auto_next", e.target.checked);
  });
  document.getElementById("chk-skeleton").addEventListener("change", (e) => {
    appState.showSkeleton = e.target.checked;
    drawCanvas();
  });
  document.getElementById("chk-labels").addEventListener("change", (e) => {
    appState.showLabels = e.target.checked;
    drawCanvas();
  });
  document.getElementById("chk-bbox").addEventListener("change", (e) => {
    appState.showBbox = e.target.checked;
    drawCanvas();
  });

  // Canvas Interactions
  canvas.addEventListener("mousedown", onCanvasMouseDown);
  canvas.addEventListener("mousemove", onCanvasMouseMove);
  canvas.addEventListener("mouseup", onCanvasMouseUp);
  canvas.addEventListener("mouseleave", () => {
    appState.isMouseOverCanvas = false;
    drawCanvas();
  });
  canvas.addEventListener("wheel", onCanvasWheel, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Window Resize
  window.addEventListener("resize", resizeCanvas);

  // Global Keyboard Shortcuts
  window.addEventListener("keydown", onKeyDown);
}

// Instance Management
function addCowInstance() {
  pushHistoryState();
  appState.instances.push(createEmptyInstance());
  appState.activeInstanceIndex = appState.instances.length - 1;
  appState.selectedKptIndex = 0; // Automatically reset to 0: head_top (Đầu) for new cow
  renderInstanceTabs();
  renderKeypointPalette();
  drawCanvas();
  showToast(`Đã thêm Con bò #${appState.activeInstanceIndex + 1} (Bắt đầu từ điểm 0: Đầu)`, "info");
}

function deleteCowInstance() {
  pushHistoryState();
  if (appState.instances.length <= 1) {
    // Reset instance keypoints instead of deleting last
    appState.instances[0] = createEmptyInstance();
    renderKeypointPalette();
    drawCanvas();
    showToast("Đã làm mới dữ liệu con bò hiện tại", "info");
    return;
  }

  appState.instances.splice(appState.activeInstanceIndex, 1);
  if (appState.activeInstanceIndex >= appState.instances.length) {
    appState.activeInstanceIndex = appState.instances.length - 1;
  }
  renderInstanceTabs();
  renderKeypointPalette();
  drawCanvas();
  showToast("Đã xóa con bò được chọn", "info");
}

function zoomToCowInstance(idx) {
  if (idx < 0 || idx >= appState.instances.length) return;

  appState.activeInstanceIndex = idx;
  appState.selectedKptIndex = 0; // Automatically reset to point 0: head_top (Đỉnh Đầu)

  autoCalculateBbox();
  const inst = getActiveInstance();

  if (appState.currentImageObj) {
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = appState.currentImageObj.width;
    const ih = appState.currentImageObj.height;

    let bbox = inst.bbox;
    if (!bbox || bbox[2] <= 0 || bbox[3] <= 0) {
      bbox = [0.5, 0.5, 0.6, 0.6];
    }

    const [cx, cy, w, h] = bbox;
    const bw = Math.max(w * iw, 40);
    const bh = Math.max(h * ih, 40);

    // Comfortably frame cow with margin
    const cropW = bw * 1.4;
    const cropH = bh * 1.4;

    const targetScale = Math.min(cw / cropW, ch / cropH);
    appState.scale = Math.max(0.15, Math.min(targetScale, 4.5));

  …3812 tokens truncated…nst dy = kpt.y * ih - py;
    if (Math.sqrt(dx * dx + dy * dy) <= threshold) {
      return i;
    }
  }
  return -1;
}

// Canvas Mouse Events
function onCanvasMouseDown(evt) {
  if (!appState.currentImageObj) return;

  const coords = getNormalizedImageCoords(evt);
  const nearIdx = findKeypointNear(coords.px, coords.py);

  // Right Click -> Delete keypoint if clicked on existing point, or Pan
  if (evt.button === 2) {
    if (nearIdx !== -1) {
      pushHistoryState();
      // Right-clicked on keypoint -> DELETE / ABSENT (v = 0)
      const activeInst = getActiveInstance();
      activeInst.keypoints[nearIdx].v = 0;
      showToast(`❌ Đã xóa điểm ${KEYPOINT_NAMES_VIETNAMESE[nearIdx]}`, "info");
      renderKeypointPalette();
      drawCanvas();
    } else {
      // Right-clicked open space -> Start Panning
      appState.isPanning = true;
      appState.startPanX = evt.clientX - appState.panX;
      appState.startPanY = evt.clientY - appState.panY;
    }
    return;
  }

  // Middle Click -> Pan
  if (evt.button === 1) {
    appState.isPanning = true;
    appState.startPanX = evt.clientX - appState.panX;
    appState.startPanY = evt.clientY - appState.panY;
    return;
  }

  // Left Click -> Select / Move / Place Keypoint
  if (evt.button === 0) {
    pushHistoryState();
    const activeInst = getActiveInstance();

    if (nearIdx !== -1) {
      // Clicked on existing keypoint -> Start dragging & select
      appState.selectedKptIndex = nearIdx;
      appState.isDraggingKpt = true;
      appState.dragKptIndex = nearIdx;
    } else {
      // Clicked in open space -> Place current selected keypoint
      const kptIdx = appState.selectedKptIndex;

      if (appState.batchMode) {
        let targetCowIdx = -1;
        const candidateIndices = [];
        appState.instances.forEach((inst, i) => {
          if (inst.keypoints[kptIdx].v === 0) {
            candidateIndices.push(i);
          }
        });

        if (candidateIndices.length === 0) {
          // All existing cows already have this keypoint -> Auto-create a new cow instance!
          appState.instances.push(createEmptyInstance());
          targetCowIdx = appState.instances.length - 1;
        } else if (candidateIndices.length === 1) {
          targetCowIdx = candidateIndices[0];
        } else {
          // Multiple candidate cows don't have this keypoint -> Find closest cow to (coords.x, coords.y)
          let minDistance = Infinity;
          candidateIndices.forEach(i => {
            const inst = appState.instances[i];
            const placedKpts = inst.keypoints.filter(k => k.v > 0);
            if (placedKpts.length > 0) {
              let distSum = 0;
              placedKpts.forEach(k => {
                const dx = k.x - coords.x;
                const dy = k.y - coords.y;
                distSum += Math.sqrt(dx * dx + dy * dy);
              });
              const avgDist = distSum / placedKpts.length;
              if (avgDist < minDistance) {
                minDistance = avgDist;
                targetCowIdx = i;
              }
            }
          });
          if (targetCowIdx === -1) targetCowIdx = candidateIndices[0];
        }

        appState.activeInstanceIndex = targetCowIdx;
        const targetInst = appState.instances[targetCowIdx];
        targetInst.keypoints[kptIdx] = { x: coords.x, y: coords.y, v: 2 };
        appState.isDraggingKpt = true;
        appState.dragKptIndex = kptIdx;
        autoCalculateBbox();
      } else {
        // Single cow mode
        activeInst.keypoints[kptIdx] = { x: coords.x, y: coords.y, v: 2 };
        appState.isDraggingKpt = true;
        appState.dragKptIndex = kptIdx;
        autoCalculateBbox();

        // AUTO-ADVANCE to NEXT keypoint if toggle is ON!
        if (appState.autoNextKpt) {
          const currentPos = LOGICAL_KEYPOINT_CYCLE_ORDER.indexOf(appState.selectedKptIndex);
          const nextPos = (currentPos + 1) % LOGICAL_KEYPOINT_CYCLE_ORDER.length;
          appState.selectedKptIndex = LOGICAL_KEYPOINT_CYCLE_ORDER[nextPos];
        }
      }
    }

    renderKeypointPalette();
    drawCanvas();
  }
}

function onCanvasMouseMove(evt) {
  const rect = canvas.getBoundingClientRect();
  appState.mouseCanvasX = evt.clientX - rect.left;
  appState.mouseCanvasY = evt.clientY - rect.top;
  appState.isMouseOverCanvas = true;

  if (appState.isPanning) {
    appState.panX = evt.clientX - appState.startPanX;
    appState.panY = evt.clientY - appState.startPanY;
    drawCanvas();
    return;
  }

  if (appState.isDraggingKpt && appState.dragKptIndex !== -1) {
    appState.isDirty = true;
    const coords = getNormalizedImageCoords(evt);
    const activeInst = getActiveInstance();
    activeInst.keypoints[appState.dragKptIndex].x = coords.x;
    activeInst.keypoints[appState.dragKptIndex].y = coords.y;
    autoCalculateBbox();
    drawCanvas();
    return;
  }

  drawCanvas();
}

function onCanvasMouseUp(evt) {
  appState.isPanning = false;
  appState.isDraggingKpt = false;
  appState.dragKptIndex = -1;
}

function onCanvasWheel(evt) {
  evt.preventDefault();
  const zoomFactor = evt.deltaY < 0 ? 1.15 : 0.85;

  const rect = canvas.getBoundingClientRect();
  const mouseX = evt.clientX - rect.left;
  const mouseY = evt.clientY - rect.top;

  appState.panX = mouseX - (mouseX - appState.panX) * zoomFactor;
  appState.panY = mouseY - (mouseY - appState.panY) * zoomFactor;
  appState.scale *= zoomFactor;

  drawCanvas();
}

// Recalculate bounding box around keypoints for active cow
function autoCalculateBbox() {
  const activeInst = getActiveInstance();
  const activeKpts = activeInst.keypoints.filter(k => k.v > 0);
  if (activeKpts.length === 0) return;

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  activeKpts.forEach(k => {
    if (k.x < minX) minX = k.x;
    if (k.x > maxX) maxX = k.x;
    if (k.y < minY) minY = k.y;
    if (k.y > maxY) maxY = k.y;
  });

  const marginX = 0.05;
  const marginY = 0.05;
  minX = Math.max(0, minX - marginX);
  maxX = Math.min(1, maxX + marginX);
  minY = Math.max(0, minY - marginY);
  maxY = Math.min(1, maxY + marginY);

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const w = maxX - minX;
  const h = maxY - minY;

  activeInst.bbox = [cx, cy, w, h];
}

// Select & Visibility
function selectKeypoint(idx) {
  appState.selectedKptIndex = idx;
  renderKeypointPalette();
  drawCanvas();
}

function setVisibility(v) {
  pushHistoryState();
  const activeInst = getActiveInstance();
  activeInst.keypoints[appState.selectedKptIndex].v = v;
  renderKeypointPalette();
  drawCanvas();
}

// Save Annotation (All Cow Instances)
async function saveAnnotation(options = {}) {
  const silent = (typeof options === "object" && options.silent) || false;
  if (appState.currentIndex < 0) return false;
  const imgMeta = appState.filteredImages[appState.currentIndex];

  if (!silent) showLoading(true, "Đang lưu nhãn...");
  try {
    let saveSource = appState.annotationSource;
    if (saveSource === "ai_v7_pose") {
      saveSource = "human_revised";
    }

    const res = await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dataset: appState.dataset,
        path: imgMeta.path,
        instances: appState.instances,
        source: saveSource
      })
    });
    const result = await res.json();
    if (result.success) {
      appState.isDirty = false;
      appState.annotationSource = saveSource;
      imgMeta.annotated = true;
      imgMeta.reviewed = true;
      imgMeta.source = saveSource;

      appState.lastWorkedPath = imgMeta.path;
      localStorage.setItem("cow_annotator_last_worked_path", imgMeta.path);

      // Fast DOM update for current active item without rebuilding 24,000 nodes
      const activeItem = imageListEl.querySelector(`.image-item.active`);
      if (activeItem) {
        activeItem.classList.remove("done", "ai-pending", "human-revised");
        if (imgMeta.source === "human_revised") {
          activeItem.classList.add("human-revised");
        } else {
          activeItem.classList.add("done");
        }
      }



      updateProgressStats();

      // Auto-refresh daily stats modal live if open
      const modalStats = document.getElementById("modal-daily-stats");
      if (modalStats && !modalStats.classList.contains("hidden")) {
        openDailyStatsModal();
      }

      if (silent) {
        showToast(`💾 Đã tự động lưu: ${imgMeta.name}`, "success");
      } else {
        showToast(`Lưu nhãn thành công (${appState.instances.length} con bò)!`, "success");
      }
      return true;
    } else {
      showToast("Lỗi khi lưu nhãn: " + result.error, "error");
      return false;
    }
  } catch (err) {
    showToast("Không thể kết nối Server để lưu nhãn", "error");
    return false;
  } finally {
    if (!silent) showLoading(false);
  }
}

// AI Auto-Predict (Detects ALL Cow Instances in Image)
async function autoPredict() {
  if (appState.currentIndex < 0) return;
  const imgMeta = appState.filteredImages[appState.currentIndex];

  showLoading(true, "✨ AI đang tự động tìm tất cả các con bò & chấm nhãn...");
  try {
    const res = await fetch("/api/auto-predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataset: appState.dataset, path: imgMeta.path })
    });
    const result = await res.json();

    if (result.success && result.instances && result.instances.length > 0) {
      appState.isDirty = true;
      appState.annotationSource = result.source || "ai_v7_pose";
      appState.instances = result.instances;
      appState.activeInstanceIndex = 0;
      showToast(`✨ AI đã phát hiện & chấm xong ${result.instances.length} con bò!`, "success");
      renderKeypointPalette();
      drawCanvas();
    } else {
      showToast("AI chưa nhận diện được bò: " + (result.error || "No cow detected"), "error");
    }
  } catch (err) {
    showToast("Lỗi kết nối AI Auto-Predict", "error");
  } finally {
    showLoading(false);
  }
}

// Clear AI Keypoints for current image
function clearAIPoints() {
  if (appState.currentIndex < 0) return;
  pushHistoryState();

  appState.instances.forEach(inst => {
    inst.keypoints.forEach(k => {
      k.x = 0;
      k.y = 0;
      k.v = 0;
    });
  });

  appState.selectedKptIndex = 0;
  appState.annotationSource = "human";
  appState.isDirty = true;

  renderKeypointPalette();
  drawCanvas();
  showToast("🧹 Đã xóa toàn bộ điểm AI chấm! Sẵn sàng chấm tay từ đầu (Điểm 0).", "info");
}

// Navigation
function prevImage() {
  if (appState.currentIndex > 0) {
    loadImageAtIndex(appState.currentIndex - 1);
  }
}

function nextImage() {
  if (appState.currentIndex < appState.filteredImages.length - 1) {
    loadImageAtIndex(appState.currentIndex + 1);
  }
}

// Go to last worked image or nearest unfinished image
function goToLastWorkedOrUnfinishedImage() {
  if (!appState.filteredImages || appState.filteredImages.length === 0) {
    showToast("Danh sách ảnh trống", "info");
    return;
  }

  const currentImg = appState.filteredImages[appState.currentIndex];
  const currentPath = currentImg ? currentImg.path : null;

  // 1. Try last worked image path if it's different from current image
  if (appState.lastWorkedPath && appState.lastWorkedPath !== currentPath) {
    const foundIdx = appState.filteredImages.findIndex(img => img.path === appState.lastWorkedPath);
    if (foundIdx !== -1) {
      loadImageAtIndex(foundIdx);
      showToast(`↩️ Đã quay về ảnh đang chấm dở / mới chấm: #${foundIdx + 1} (${appState.filteredImages[foundIdx].name})`, "success");
      return;
    }
  }

  // 2. Try previous visited image from history stack
  if (appState.visitedImagesHistory && appState.visitedImagesHistory.length > 0) {
    for (let i = appState.visitedImagesHistory.length - 1; i >= 0; i--) {
      const histPath = appState.visitedImagesHistory[i];
      if (histPath !== currentPath) {
        const foundIdx = appState.filteredImages.findIndex(img => img.path === histPath);
        if (foundIdx !== -1) {
          loadImageAtIndex(foundIdx);
          showToast(`↩️ Đã quay về ảnh trước đó: #${foundIdx + 1} (${appState.filteredImages[foundIdx].name})`, "info");
          return;
        }
      }
    }
  }

  // 3. Fallback: Find nearest unfinished / AI-annotated image in current filtered list
  const unfinishedIdx = appState.filteredImages.findIndex((img, idx) => idx !== appState.currentIndex && (!img.reviewed || img.source === "ai_v7_pose"));
  if (unfinishedIdx !== -1) {
    loadImageAtIndex(unfinishedIdx);
    showToast(`🎯 Đã quay về ảnh chưa chấm xong: #${unfinishedIdx + 1} (${appState.filteredImages[unfinishedIdx].name})`, "info");
    return;
  }

  showToast("Bạn đang ở ảnh vừa chấm / không tìm thấy ảnh chấm dở khác", "info");
}

// Keydown Shortcuts
function onKeyDown(evt) {
  if (evt.target.tagName === "INPUT" || evt.target.tagName === "SELECT") return;

  const key = evt.key.toUpperCase();

  // Back to last worked / unfinished image (B without Ctrl)
  if (key === "B" && !evt.ctrlKey) {
    evt.preventDefault();
    goToLastWorkedOrUnfinishedImage();
    return;
  }

  // Switch Next Cow & Zoom + Point 0 (X)
  if (key === "X" && !evt.ctrlKey) {
    evt.preventDefault();
    if (appState.instances.length > 0) {
      const nextCowIdx = (appState.activeInstanceIndex + 1) % appState.instances.length;
      zoomToCowInstance(nextCowIdx);
      showToast(`🎯 Con bò #${nextCowIdx + 1}/${appState.instances.length} - Zoom (Point [0] Đỉnh Đầu)`, "info");
    }
    return;
  }

  // Switch Prev Cow & Zoom + Point 0 (Z without Ctrl)
  if (key === "Z" && !evt.ctrlKey) {
    evt.preventDefault();
    if (appState.instances.length > 0) {
      const prevCowIdx = (appState.activeInstanceIndex - 1 + appState.instances.length) % appState.instances.length;
      zoomToCowInstance(prevCowIdx);
      showToast(`🎯 Con bò #${prevCowIdx + 1}/${appState.instances.length} - Zoom (Point [0] Đỉnh Đầu)`, "info");
    }
    return;
  }

  // Delete Cow Instance (C)
  if (key === "C" && !evt.ctrlKey) {
    evt.preventDefault();
    deleteCowInstance();
    return;
  }

  // Add Cow Instance (D)
  if (key === "D") {
    evt.preventDefault();
    addCowInstance();
    return;
  }

  // Navigation Images
  if (key === "P" || evt.key === "ArrowLeft") prevImage();
  if (key === "N" || evt.key === "ArrowRight") nextImage();

  // Undo (Ctrl+Z)
  if (evt.ctrlKey && key === "Z") {
    evt.preventDefault();
    undoAction();
    return;
  }

  // Save (Ctrl+S)
  if (evt.ctrlKey && key === "S") {
    evt.preventDefault();
    saveAnnotation();
    return;
  }

  // Cycle Next Keypoint (S without Ctrl)
  if (key === "S" && !evt.ctrlKey) {
    evt.preventDefault();
    const currentPos = LOGICAL_KEYPOINT_CYCLE_ORDER.indexOf(appState.selectedKptIndex);
    const nextPos = (currentPos + 1) % LOGICAL_KEYPOINT_CYCLE_ORDER.length;
    selectKeypoint(LOGICAL_KEYPOINT_CYCLE_ORDER[nextPos]);
    return;
  }

  // Cycle Previous Keypoint (A without Ctrl - Lùi điểm trước)
  if (key === "A" && !evt.ctrlKey) {
    evt.preventDefault();
    const currentPos = LOGICAL_KEYPOINT_CYCLE_ORDER.indexOf(appState.selectedKptIndex);
    const prevPos = (currentPos - 1 + LOGICAL_KEYPOINT_CYCLE_ORDER.length) % LOGICAL_KEYPOINT_CYCLE_ORDER.length;
    selectKeypoint(LOGICAL_KEYPOINT_CYCLE_ORDER[prevPos]);
    return;
  }

  // Cycle visibility (Space or V)
  if (evt.key === " " || key === "V") {
    evt.preventDefault();
    const activeInst = getActiveInstance();
    const currentVis = activeInst.keypoints[appState.selectedKptIndex].v;
    const nextVis = (currentVis + 1) % 3;
    setVisibility(nextVis);
  }

  // Reset View (R)
  if (key === "R" && !evt.ctrlKey) resetCanvasView();

  if (evt.key === "Escape") {
    closeDailyStatsModal();
  }

  // Keypoint selection keys 1..9, 0, Q, W, E, R, T, Y
  const keyMap = {
    "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "8": 7, "9": 8, "0": 9,
    "Q": 10, "W": 11, "E": 12, "T": 13, "Y": 14, "U": 15
  };
  if (keyMap[key] !== undefined) {
    selectKeypoint(keyMap[key]);
  }
}

// Daily Stats Modal Handlers
async function openDailyStatsModal() {
  const modal = document.getElementById("modal-daily-stats");
  if (!modal) return;

  modal.classList.remove("hidden");
  const tbody = document.getElementById("daily-stats-tbody");
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">Đang tính toán tổng hợp dữ liệu từ tất cả bộ dữ liệu...</td></tr>`;
  }

  try {
    const res = await fetch(`/api/daily-stats?_t=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    const data = await res.json();
    console.log("Daily Stats API Response:", data);

    const totals = data.totals || { files: 0, cows: 0, keypoints: 0 };
    const elFiles = document.getElementById("stat-total-files");
    const elCows = document.getElementById("stat-total-cows");
    const elKpts = document.getElementById("stat-total-kpts");

    if (elFiles) elFiles.textContent = (totals.files || 0).toLocaleString();
    if (elCows) elCows.textContent = (totals.cows || 0).toLocaleString();
    if (elKpts) elKpts.textContent = (totals.keypoints || 0).toLocaleString();

    const dailyList = data.daily || [];
    if (!tbody) return;

    if (dailyList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">Chưa có lịch sử chấm nhãn</td></tr>`;
      return;
    }

    const maxFiles = Math.max(...dailyList.map(d => d.files || 0), 1);
    const todayStr = new Date().toISOString().split('T')[0];

    tbody.innerHTML = "";
    dailyList.forEach(item => {
      const tr = document.createElement("tr");
      const isToday = item.date === todayStr;
      if (isToday) tr.className = "today-row";

      const files = item.files || 0;
      const cows = item.cows || 0;
      const kpts = item.keypoints || 0;
      const pct = Math.min(100, Math.round((files / maxFiles) * 100));
      const dateDisplay = isToday ? `🌟 ${item.date} (Hôm nay)` : item.date;

      tr.innerHTML = `
        <td style="font-weight: 600;">${dateDisplay}</td>
        <td style="font-weight: 700; color: #38bdf8;">${files.toLocaleString()} ảnh</td>
        <td>${cows.toLocaleString()} con</td>
        <td style="color: #4ade80;">${kpts.toLocaleString()} điểm</td>
        <td style="vertical-align: middle; width: 140px;">
          <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden;">
            <div style="width: ${pct}%; height: 100%; background: ${isToday ? '#22c55e' : '#38bdf8'};"></div>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #f87171; padding: 20px;">Lỗi khi tải dữ liệu lịch sử</td></tr>`;
  }
}

function closeDailyStatsModal() {
  const modal = document.getElementById("modal-daily-stats");
  if (modal) modal.classList.add("hidden");
}

// UI Helpers
function showLoading(show, text = "") {
  loadingOverlay.classList.toggle("hidden", !show);
  if (text) document.getElementById("loading-text").textContent = text;
}

function showToast(msg, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

