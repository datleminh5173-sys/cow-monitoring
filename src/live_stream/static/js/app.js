/**
 * Cow Monitoring AI - Reactive Frontend Controller & Stream Watchdog
 */

let state = {
    mode: 'all_in_one',
    conf: 0.15,
    conf_kpt: 0.15,
    iou_filter: 0.60,
    imgsz: 896,
    crop_imgsz: 640,
    crop_zoom_pose: true,
    model_name: '',
    model_path: '',
    presets: {},
    videos: [],
    current_video: '',
    layer_mask: true,
    layer_skeleton: true,
    layer_obb: false,
    layer_box: true,
    layer_id: true,
    layer_health: true,
    layer_eartag: true,
    layer_mastitis: true,
    anti_duplicate: true,
    health_data: [],
    ambient_temperature_c: null,
    ambient_humidity_pct: null,
    heat_stress_enabled: true
};

// 1. Live Stream Connection & Error Recovery
function setupLiveFeedWatchdog() {
    const liveFeedEl = document.getElementById('liveFeed');
    if (!liveFeedEl) return;

    let reconnectAttempts = 0;

    liveFeedEl.onerror = () => {
        reconnectAttempts++;
        console.warn(`[Watchdog] Live stream interrupted (lần ${reconnectAttempts}), tự kết nối lại...`);
        setTimeout(() => {
            liveFeedEl.src = '/video_feed?t=' + Date.now();
        }, Math.min(2500, 400 * reconnectAttempts));
    };

    liveFeedEl.onload = () => {
        reconnectAttempts = 0;
    };

    // Kiem tra dinh ky chi khi anh chua co du lieu khung hinh (naturalWidth === 0)
    let stallCount = 0;
    setInterval(() => {
        if (liveFeedEl.naturalWidth === 0) {
            stallCount++;
            if (stallCount >= 3) {
                console.warn('[Watchdog] Stream chua co anh, thu ket noi lai...');
                liveFeedEl.src = '/video_feed?t=' + Date.now();
                stallCount = 0;
            }
        } else {
            stallCount = 0;
        }
    }, 3000);
}

// 1.1 Sidebar Tab Controller
function switchSidebarTab(tabName) {
    const tabs = [
        { id: 'controls', navId: 'tabNavControls', panelId: 'panelControls' },
        { id: 'models', navId: 'tabNavModels', panelId: 'panelModels' },
        { id: 'health', navId: 'tabNavHealth', panelId: 'panelHealth' },
        { id: 'feed', navId: 'tabNavFeed', panelId: 'panelFeed' },
        { id: 'media', navId: 'tabNavMedia', panelId: 'panelMedia' },
        { id: 'export', navId: 'tabNavExport', panelId: 'panelExport' }
    ];

    tabs.forEach(t => {
        const navEl = document.getElementById(t.navId);
        const panelEl = document.getElementById(t.panelId);
        if (t.id === tabName) {
            if (navEl) navEl.classList.add('active');
            if (panelEl) panelEl.classList.add('active');
        } else {
            if (navEl) navEl.classList.remove('active');
            if (panelEl) panelEl.classList.remove('active');
        }
    });

    try {
        localStorage.setItem('active_sidebar_tab', tabName);
    } catch (e) {}
}

function initSidebarTab() {
    let saved = 'controls';
    try {
        saved = localStorage.getItem('active_sidebar_tab') || 'controls';
    } catch (e) {}
    switchSidebarTab(saved);
}

function setupCowVideoClickListener() {
    const liveFeedEl = document.getElementById('liveFeed');
    if (!liveFeedEl) return;
    liveFeedEl.style.cursor = 'pointer';
    liveFeedEl.title = 'Nhấp vào một con bò trên video để xem ngay hành động chi tiết';

    liveFeedEl.addEventListener('click', (e) => {
        if (!state.health_data || state.health_data.length === 0) return;
        const rect = liveFeedEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        
        const clickRelX = (e.clientX - rect.left) / rect.width;
        const clickRelY = (e.clientY - rect.top) / rect.height;

        const natW = liveFeedEl.naturalWidth || 1280;
        const natH = liveFeedEl.naturalHeight || 720;
        const vx = clickRelX * natW;
        const vy = clickRelY * natH;

        let clickedCow = null;
        for (const cow of state.health_data) {
            if (cow.box && cow.box.length === 4) {
                const [x1, y1, x2, y2] = cow.box;
                if (vx >= x1 && vx <= x2 && vy >= y1 && vy <= y2) {
                    clickedCow = cow;
                    break;
                }
            }
        }

        if (clickedCow) {
            toggleFocusCow(clickedCow.track_id);
            const beh = clickedCow.behavior ? clickedCow.behavior.split('(')[0].trim() : 'Đang đứng';
            const dwell = clickedCow.dwell_sec || {};
            const notice = document.getElementById('statusNotice');
            if (notice) {
                notice.innerText = `🎯 Đang soi Bò #${clickedCow.track_id}: ${beh} (Ăn: ${dwell.feeding || 0}s | Nằm: ${dwell.lying || 0}s | Đứng: ${dwell.standing || 0}s)`;
            }
        } else {
            clearCowFocus();
            const notice = document.getElementById('statusNotice');
            if (notice) notice.innerText = '👀 Đã hủy soi - Hiện toàn bộ đàn bò';
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setupLiveFeedWatchdog();
        initSidebarTab();
        setupCowVideoClickListener();
    });
} else {
    setupLiveFeedWatchdog();
    initSidebarTab();
    setupCowVideoClickListener();
}

// 2. State Synchronization
async function fetchState() {
    try {
        const res = await fetch('/api/state');
        const data = await res.json();
        
        state = { ...state, ...data };
        updateUI();
    } catch (err) {
        console.error('Failed to sync state:', err);
    }
}

let _lastModelCount = 0;
let _lastVideoCount = 0;
let _lastActiveModelPath = '';
let _lastActiveVideoPath = '';
let _hasInitialRender = false;

function updateUI() {
    // Stats
    document.getElementById('statCurrCows').innerText = `${state.current_cow_count || 0} con`;
    document.getElementById('statTotalCows').innerText = `${state.total_unique_cows || 0} con`;
    document.getElementById('fpsBadge').innerText = `${(state.current_fps || 0).toFixed(1)} FPS`;
    
    // Sliders (only sync if user is not actively dragging)
    const confSlider = document.getElementById('sliderConf');
    if (confSlider && document.activeElement !== confSlider) {
        confSlider.value = state.conf;
        document.getElementById('confVal').innerText = Number(state.conf).toFixed(2);
    }
    const confKptSlider = document.getElementById('sliderConfKpt');
    if (confKptSlider && document.activeElement !== confKptSlider) {
        confKptSlider.value = state.conf_kpt;
        document.getElementById('confKptVal').innerText = Number(state.conf_kpt).toFixed(2);
    }
    const iouSlider = document.getElementById('sliderIoU');
    if (iouSlider && document.activeElement !== iouSlider) {
        const iouV = state.iou_filter_thresh || state.iou_filter || 0.60;
        iouSlider.value = iouV;
        document.getElementById('iouVal').innerText = Number(iouV).toFixed(2);
    }
    
    // Mode UI
    updateModeTabs();
    updateViewModeUI();
    
    // Imgsz buttons (Full Frame)
    document.querySelectorAll('[id^="btnImg"]').forEach(btn => btn.classList.remove('active'));
    const activeImgBtn = document.getElementById(`btnImg${state.imgsz}`);
    if (activeImgBtn) activeImgBtn.classList.add('active');

    // Crop Imgsz buttons (Per-Cow Crop Zoom)
    document.querySelectorAll('.btn-crop-sz').forEach(btn => btn.classList.remove('active'));
    const cropSz = state.crop_imgsz || 640;
    const activeCropBtn = document.getElementById(`btnCrop${cropSz}`);
    if (activeCropBtn) activeCropBtn.classList.add('active');

    // Image Enhancement Filter buttons
    document.querySelectorAll('.btn-flt').forEach(btn => btn.classList.remove('active'));
    const currentFlt = state.image_filter || 'normal';
    const activeFltBtn = document.getElementById(`btnFilter_${currentFlt}`);
    if (activeFltBtn) activeFltBtn.classList.add('active');

    // Sync Crop-Zoom Pose Button
    const cropZoomBtn = document.getElementById('btnCropZoomPose');
    if (cropZoomBtn) {
        if (state.crop_zoom_pose) {
            cropZoomBtn.style.background = 'linear-gradient(135deg, rgba(0, 242, 254, 0.25), rgba(79, 172, 254, 0.25))';
            cropZoomBtn.style.borderColor = 'var(--cyan-400)';
            cropZoomBtn.style.color = '#fff';
            cropZoomBtn.innerText = '🔍 Phóng To Từng Con (Crop-Zoom High-Res: ON)';
        } else {
            cropZoomBtn.style.background = 'rgba(255,255,255,0.05)';
            cropZoomBtn.style.borderColor = 'var(--border-subtle)';
            cropZoomBtn.style.color = 'var(--text-secondary)';
            cropZoomBtn.innerText = '🔍 Phóng To Từng Con (Crop-Zoom High-Res: OFF)';
        }
    }

    // Sync Turbo Mode Button
    const turboBtn = document.getElementById('btnTurboMode');
    if (turboBtn) {
        if (state.turbo_mode !== false) {
            turboBtn.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.35))';
            turboBtn.style.borderColor = '#10b981';
            turboBtn.style.color = '#fff';
            turboBtn.innerText = '⚡ Chế Độ Siêu Tốc (Turbo 45-60 FPS: BẬT)';
        } else {
            turboBtn.style.background = 'rgba(255,255,255,0.05)';
            turboBtn.style.borderColor = 'var(--border-subtle)';
            turboBtn.style.color = 'var(--text-secondary)';
            turboBtn.innerText = '⚡ Chế Độ Siêu Tốc (Turbo 45-60 FPS: TẮT)';
        }
    }

    // Sync Engine buttons & badge
    const eng = state.engine_type || 'pytorch';
    document.querySelectorAll('.btn-eng').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btnEngine_${eng}`)?.classList.add('active');
    
    const badge = document.getElementById('engineBadge');
    if (badge) {
        if (eng === 'tensorrt') {
            badge.style.color = 'var(--cyan-400)';
            badge.style.borderColor = 'var(--cyan-400)';
            badge.innerHTML = '⚡ TensorRT GPU';
        } else if (eng === 'openvino') {
            badge.style.color = 'var(--emerald-400)';
            badge.style.borderColor = 'var(--emerald-400)';
            badge.innerHTML = '💎 OpenVINO CPU';
        } else {
            badge.style.color = '#10b981';
            badge.style.borderColor = '#10b981';
            badge.innerHTML = '🟢 PyTorch CUDA';
        }
    }

    // Sync TTA button
    const btnTta = document.getElementById('btnToggleTTA');
    if (btnTta) {
        if (state.enable_tta) {
            btnTta.style.background = 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.25))';
            btnTta.style.borderColor = 'var(--amber-400)';
            btnTta.style.color = '#fff';
            btnTta.innerText = '🔍 TTA Bắt Nét (Test-Time Augment): BẬT (ON)';
        } else {
            btnTta.style.background = 'rgba(255,255,255,0.05)';
            btnTta.style.borderColor = 'var(--border-subtle)';
            btnTta.style.color = 'var(--text-secondary)';
            btnTta.innerText = '🔍 TTA Bắt Nét (Test-Time Augment): TẮT (OFF)';
        }
    }

    // Sync FPS Selector (DO NOT overwrite if user is actively interacting with dropdown)
    const fpsSel = document.getElementById('fpsSelect');
    if (fpsSel && state.target_fps && document.activeElement !== fpsSel) {
        fpsSel.value = String(state.target_fps);
    }

    // Layers
    updateToggleChips();

    // Health & Diagnostics Analytics
    renderHealthAnalytics();

    // Models & Videos list (Only render when list changes or on first load)
    const totalPresets = Object.values(state.presets || {}).reduce((acc, l) => acc + (l ? l.length : 0), 0);
    const totalVideos = (state.videos || []).length;
    const curModelPath = state.detect_model_path || state.pose_model_path || '';
    const curVideoPath = state.current_video_path || '';

    if (!_hasInitialRender || totalPresets !== _lastModelCount || totalVideos !== _lastVideoCount || curModelPath !== _lastActiveModelPath) {
        _lastModelCount = totalPresets;
        _lastVideoCount = totalVideos;
        _lastActiveModelPath = curModelPath;
        _hasInitialRender = true;
        renderModelList();
        renderVideoList();
    }

    if (curVideoPath && curVideoPath !== _lastActiveVideoPath) {
        _lastActiveVideoPath = curVideoPath;
        highlightActiveVideo(curVideoPath);
        const vName = curVideoPath.split(/[\\/]/).pop();
        updatePlayerHeader(vName);
    }
    
    // Update Export Panel Current Video Name
    const expVidNameEl = document.getElementById('exportCurrentVideoName');
    if (expVidNameEl && state.current_video_path) {
        const vName = state.current_video_path.split(/[\\/]/).pop();
        expVidNameEl.innerText = vName;
    }

    if (state.mode === 'all_in_one') {
        const dName = state.detect_model_name || 'Detect';
        const pName = state.pose_model_name || 'Pose';
        const sName = state.seg_model_name || 'Seg';
        const dpName = state.depth_model_name || 'Depth';
        document.getElementById('activeModelLabel').innerText = `4-in-1: ${dName} + ${pName} + ${sName} + ${dpName}`;
    } else if (state.model_name) {
        document.getElementById('activeModelLabel').innerText = `Mô hình: ${state.model_name}`;
    }
}

function updateViewModeUI() {
    const vMode = state.view_mode || 'overlay';
    
    const btnOverlay = document.getElementById('btnViewOverlay');
    const btnSplit = document.getElementById('btnViewSplit');
    const btnBlack = document.getElementById('btnViewBlack');
    const badge = document.getElementById('viewModeBadge');
    const btnSplitNavText = document.getElementById('btnSplitViewText');

    if (btnOverlay) btnOverlay.classList.remove('active', 'active-split');
    if (btnSplit) btnSplit.classList.remove('active', 'active-split');
    if (btnBlack) btnBlack.classList.remove('active', 'active-split');

    if (vMode === 'overlay') {
        if (btnOverlay) btnOverlay.classList.add('active');
        if (badge) badge.innerText = '📺 Chế Độ 1 (Vẽ Trên Video)';
        if (btnSplitNavText) btnSplitNavText.innerText = 'Chế Độ 2: Song Song 1:1';
    } else if (vMode === 'split_screen') {
        if (btnSplit) btnSplit.classList.add('active-split');
        if (badge) badge.innerText = '✨ Chế Độ 2 (Song Song 1:1)';
        if (btnSplitNavText) btnSplitNavText.innerText = 'Chế Độ 1: Vẽ Lên Video';
    } else if (vMode === 'black_canvas') {
        if (btnBlack) btnBlack.classList.add('active');
        if (badge) badge.innerText = '🌌 Màn Hình Đen Studio';
        if (btnSplitNavText) btnSplitNavText.innerText = 'Chế Độ 2: Song Song 1:1';
    }
}

async function setViewMode(vMode) {
    state.view_mode = vMode;
    updateViewModeUI();
    const notice = document.getElementById('viewModeNotice');
    const modeNames = {
        overlay: '📺 Chế độ 1: Vẽ trực tiếp lên Video',
        split_screen: '✨ Chế độ 2: Song song 1:1 (Video Gốc & AI Studio)',
        black_canvas: '🌌 Chế độ 3: Màn hình đen Studio (Chuyên sâu)'
    };
    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ view_mode: vMode })
        });
        if (notice) notice.innerText = `👁️ Đã chuyển sang: ${modeNames[vMode] || vMode}`;
        await fetchState();
    } catch (err) {
        console.error('Failed to update view mode:', err);
    }
}

function toggleSplitViewMode() {
    const current = state.view_mode || 'overlay';
    const nextMode = current === 'split_screen' ? 'overlay' : 'split_screen';
    setViewMode(nextMode);
}

function updateModeTabs() {
    document.querySelectorAll('.mode-tab').forEach(t => t.className = 'mode-tab');
    const badge = document.getElementById('headerModeBadge');
    
    if (state.mode === 'all_in_one') {
        document.getElementById('tabAll').className = 'mode-tab active-all';
        badge.innerText = '🌟 4-IN-1 HYBRID FUSION (DETECT + POSE + SEG + DEPTH)';
        badge.style.color = 'var(--accent-gold)';
        badge.style.borderColor = 'rgba(245, 158, 11, 0.4)';
    } else if (state.mode === 'pose') {
        document.getElementById('tabPose').className = 'mode-tab active-pose';
        badge.innerText = '🦴 POSE ZERO-LAG (16 KHỚP)';
        badge.style.color = 'var(--accent-cyan)';
        badge.style.borderColor = 'rgba(0, 242, 254, 0.4)';
    } else if (state.mode === 'detect') {
        document.getElementById('tabDetect').className = 'mode-tab active-detect';
        badge.innerText = '🎯 DETECT HIGH RECALL (HỘP BÒ)';
        badge.style.color = 'var(--accent-orange)';
        badge.style.borderColor = 'rgba(249, 115, 22, 0.4)';
    } else if (state.mode === 'seg') {
        if (document.getElementById('tabSeg')) document.getElementById('tabSeg').className = 'mode-tab active-seg';
        badge.innerText = '🔮 SEGMENTATION (MẶT NẠ THẬT)';
        badge.style.color = 'var(--accent-purple)';
        badge.style.borderColor = 'rgba(168, 85, 247, 0.4)';
    } else if (state.mode === 'depth') {
        if (document.getElementById('tabDepth')) document.getElementById('tabDepth').className = 'mode-tab active-depth';
        badge.innerText = '🌊 DEPTH 3D RELIEF (ĐỘ SÂU)';
        badge.style.color = 'var(--accent-blue)';
        badge.style.borderColor = 'rgba(56, 189, 248, 0.4)';
    }
}

function updateToggleChips() {
    const setChip = (chipId, statusId, active) => {
        const chipEl = document.getElementById(chipId);
        const statusEl = document.getElementById(statusId);
        if (!chipEl) return;
        if (active) {
            chipEl.classList.add('active');
            if (statusEl) statusEl.innerText = 'ON';
        } else {
            chipEl.classList.remove('active');
            if (statusEl) statusEl.innerText = 'OFF';
        }
    };
    setChip('chipObb', 'statusObb', !!state.layer_obb);
    setChip('chipSkeleton', 'statusSkeleton', !!state.layer_skeleton);
    setChip('chipMask', 'statusMask', !!state.layer_mask);
    setChip('chipBox', 'statusBox', !!state.layer_box);
    setChip('chipId', 'statusId', !!state.layer_id);
    setChip('chipHealth', 'statusHealth', !!state.layer_health);
    setChip('chipBehavior', 'statusBehavior', state.layer_behavior !== false);
    setChip('chipEartag', 'statusEartag', !!state.layer_eartag);
    setChip('chipMastitis', 'statusMastitis', !!state.layer_mastitis);
    setChip('chipDepth', 'statusDepth', !!state.layer_depth);
    setChip('chipHudBanner', 'statusHudBanner', !!state.show_hud_banner);
}

async function toggleFocusCow(trackId) {
    const targetId = Number(trackId);
    if (state.focused_cow_id === targetId) {
        state.focused_cow_id = null;
    } else {
        state.focused_cow_id = targetId;
    }
    
    renderHealthAnalytics();
    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                focused_cow_id: state.focused_cow_id !== null ? state.focused_cow_id : 0,
                clear_focus: state.focused_cow_id === null
            })
        });
        await fetchState();
    } catch (err) {
        console.error('Failed to toggle cow focus:', err);
    }
}

function clearCowFocus() {
    if (state.focused_cow_id !== null) {
        toggleFocusCow(state.focused_cow_id);
    }
}

let healthCategoryFilter = 'all'; // 'all', 'healthy', 'warn', 'alert'

function filterHealthCategory(category) {
    if (healthCategoryFilter === category) {
        healthCategoryFilter = 'all';
    } else {
        healthCategoryFilter = category;
    }
    renderHealthAnalytics();
}

function renderHealthAnalytics() {
    const healthData = state.health_data || [];
    const container = document.getElementById('cowHealthListContainer');
    const healthyEl = document.getElementById('statHealthyCount');
    const warnEl = document.getElementById('statWarnCount');
    const alertEl = document.getElementById('statAlertCount');
    const activeBadge = document.getElementById('activeCowsCountBadge');

    const tempInput = document.getElementById('ambientTemp');
    const humidityInput = document.getElementById('ambientHumidity');
    if (tempInput && document.activeElement !== tempInput && state.ambient_temperature_c != null) tempInput.value = state.ambient_temperature_c;
    if (humidityInput && document.activeElement !== humidityInput && state.ambient_humidity_pct != null) humidityInput.value = state.ambient_humidity_pct;
    const heatBadge = document.getElementById('heatRiskBadge');
    const heatValue = document.getElementById('heatThiValue');
    const heatCow = healthData.find(c => c.heat_risk_level && c.heat_risk_level !== 'unknown');
    if (heatValue) heatValue.innerText = heatCow ? `THI ${heatCow.heat_thi}` : 'THI --';
    if (heatBadge) {
        heatBadge.innerText = heatCow ? heatCow.heat_risk_label : 'Chưa có cảm biến';
        heatBadge.style.color = heatCow && ['severe', 'emergency'].includes(heatCow.heat_risk_level) ? '#ff4466' : '#ffb000';
        heatBadge.style.borderColor = heatBadge.style.color;
    }

    const total = healthData.length;
    let healthyCount = 0;
    let warnCount = 0;
    let alertCount = 0;

    healthData.forEach(cow => {
        if (cow.health_status === 'HEALTHY') healthyCount++;
        else if (cow.health_status && cow.health_status.includes('WARN')) warnCount++;
        else if (cow.health_status && cow.health_status.includes('ALERT')) alertCount++;
        else healthyCount++;
    });

    if (healthyEl) healthyEl.innerText = healthyCount;
    if (warnEl) warnEl.innerText = warnCount;
    if (alertEl) alertEl.innerText = alertCount;

    // Update active styling on filter buttons
    const btnHealthy = document.getElementById('btnFilterHealthy');
    const btnWarn = document.getElementById('btnFilterWarn');
    const btnAlert = document.getElementById('btnFilterAlert');

    if (btnHealthy) {
        btnHealthy.classList.toggle('active', healthCategoryFilter === 'healthy');
        const sub = btnHealthy.querySelector('.health-btn-sub');
        if (sub) sub.innerText = healthCategoryFilter === 'healthy' ? '✓ ĐANG LỌC' : '🟢 Lọc xem';
    }
    if (btnWarn) {
        btnWarn.classList.toggle('active', healthCategoryFilter === 'warn');
        const sub = btnWarn.querySelector('.health-btn-sub');
        if (sub) sub.innerText = healthCategoryFilter === 'warn' ? '✓ ĐANG LỌC' : '⚠️ Lọc xem';
    }
    if (btnAlert) {
        btnAlert.classList.toggle('active', healthCategoryFilter === 'alert');
        const sub = btnAlert.querySelector('.health-btn-sub');
        if (sub) sub.innerText = healthCategoryFilter === 'alert' ? '✓ ĐANG LỌC' : '🚨 Lọc xem';
    }

    // Filter displayed cows
    let displayedCows = healthData;
    if (healthCategoryFilter === 'healthy') {
        displayedCows = healthData.filter(c => c.health_status === 'HEALTHY' || (!c.health_status?.includes('WARN') && !c.health_status?.includes('ALERT')));
    } else if (healthCategoryFilter === 'warn') {
        displayedCows = healthData.filter(c => c.health_status && c.health_status.includes('WARN'));
    } else if (healthCategoryFilter === 'alert') {
        displayedCows = healthData.filter(c => c.health_status && c.health_status.includes('ALERT'));
    }

    if (activeBadge) {
        if (healthCategoryFilter !== 'all') {
            const catName = healthCategoryFilter === 'healthy' ? 'Khỏe mạnh' : (healthCategoryFilter === 'warn' ? 'Nguy cơ' : 'Bệnh / Què');
            activeBadge.innerHTML = `Đang lọc: <strong style="color:#fff">${displayedCows.length}/${total}</strong> con (${catName}) <span onclick="filterHealthCategory('all')" style="cursor:pointer; text-decoration:underline; margin-left:4px; color:var(--accent-cyan)">[Xem hết]</span>`;
        } else {
            activeBadge.innerText = `${total} con trong khung hình`;
        }
    }

    if (!container) return;

    if (total === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:var(--text-sub); font-size:0.8rem; padding:25px 0;">
                ⏳ Chưa phát hiện bò trong khung hình hoặc đang nạp video...
            </div>
        `;
        return;
    }

    if (displayedCows.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:var(--text-sub); font-size:0.8rem; padding:25px 0;">
                🔍 Không có con bò nào thuộc nhóm này trong khung hình hiện tại.
                <div style="margin-top:6px">
                    <button onclick="filterHealthCategory('all')" style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; font-size:0.75rem; padding:4px 10px; border-radius:4px; cursor:pointer">
                        Hiện Tất Cả Bò
                    </button>
                </div>
            </div>
        `;
        return;
    }

    const focusedId = state.focused_cow_id;

    let focusHeaderHtml = '';
    if (focusedId) {
        focusHeaderHtml = `
            <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(0,242,254,0.12); border:1px solid var(--accent-cyan); border-radius:6px; padding:6px 10px; margin-bottom:8px;">
                <span style="font-size:0.75rem; font-weight:700; color:var(--accent-cyan); display:flex; align-items:center; gap:6px">
                    🎯 Đang soi riêng: <strong>Bò #${focusedId}</strong>
                </span>
                <button onclick="clearCowFocus()" style="background:rgba(255,255,255,0.15); border:none; color:#fff; font-size:0.7rem; font-weight:700; padding:3px 8px; border-radius:4px; cursor:pointer">
                    ✖ Hiện Tất Cả
                </button>
            </div>
        `;
    }

    const cardsHtml = displayedCows.map(cow => {
        const isFocused = focusedId === cow.track_id;
        const isOtherDimmed = focusedId !== null && !isFocused;

        const isAlert = cow.health_status && cow.health_status.includes('ALERT');
        const isWarn = cow.health_status && cow.health_status.includes('WARN');
        let cardBorder = isAlert ? '#ff4466' : (isWarn ? '#ffd000' : 'rgba(50, 255, 120, 0.3)');
        let cardBg = isAlert ? 'rgba(255, 68, 102, 0.09)' : (isWarn ? 'rgba(255, 208, 0, 0.08)' : 'rgba(15, 25, 35, 0.55)');
        const scoreColor = isAlert ? '#ff4466' : (isWarn ? '#ffd000' : 'var(--accent-green)');

        if (isFocused) {
            cardBorder = 'var(--accent-cyan)';
            cardBg = 'rgba(0, 242, 254, 0.18)';
        }

        const opacityStyle = isOtherDimmed ? 'opacity: 0.40; filter: grayscale(35%);' : 'opacity: 1;';
        const transformStyle = isFocused ? 'box-shadow: 0 0 16px rgba(0,242,254,0.45); transform: scale(1.02);' : '';
        const conditionLabels = {
            lameness: 'nghi què chân',
            lameness_risk: 'nguy cơ què chân',
            prolonged_lying: 'nằm lâu bất thường',
            heat_stress_risk: 'nguy cơ stress nhiệt',
            heat_stress_watch: 'theo dõi nóng'
        };
        const conditionText = (cow.conditions || []).map(c => conditionLabels[c] || c).join(', ');

        const locoScore = cow.locomotion_score || 0;
        let locoBadge = '';
        if (locoScore === 3 || cow.health_status === 'ALERT_LAMENESS_SEVERE') {
            locoBadge = '<span style="font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:4px; background:rgba(239,68,68,0.25); border:1px solid #ef4444; color:#ff4d4d">🔴 QUÈ CẤP 3 (NẶNG)</span>';
        } else if (locoScore === 2) {
            locoBadge = '<span style="font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:4px; background:rgba(249,115,22,0.25); border:1px solid #f97316; color:#ff8c1a">🟠 QUÈ CẤP 2 (RÕ RỆT)</span>';
        } else if (locoScore === 1 || (cow.health_status || '').includes('WARN')) {
            locoBadge = '<span style="font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:4px; background:rgba(234,179,8,0.25); border:1px solid #eab308; color:#ffd000">🟡 CẤP 1 (KHẬP KHIỄNG)</span>';
        } else {
            locoBadge = '<span style="font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:4px; background:rgba(16,185,129,0.20); border:1px solid #10b981; color:#10b981">🟢 ĐIỂM 0: KHỎE MẠNH</span>';
        }

        return `
            <div class="cow-health-card ${isFocused ? 'focused-cow-card' : ''}" 
                 onclick="toggleFocusCow(${cow.track_id})"
                 title="${isFocused ? 'Nhấn để hủy soi - Hiện lại tất cả bò' : 'Nhấn để soi riêng con bò này (ẩn các con khác)'}"
                 style="border:1.5px solid ${cardBorder}; background:${cardBg}; border-radius:8px; padding:10px; transition:all 0.2s ease; cursor:pointer; margin-bottom:8px; ${opacityStyle} ${transformStyle}">
                
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px">
                    <div style="font-weight:700; font-size:0.85rem; color:#fff; display:flex; align-items:center; gap:6px; flex-wrap:wrap">
                        <span>🐄 Bò #${cow.track_id}</span>
                        ${cow.eartag ? `<span style="font-size:0.7rem; font-weight:700; padding:2px 6px; border-radius:4px; background:rgba(255,200,0,0.18); border:1px solid rgba(255,200,0,0.5); color:#ffc800">🏷️ #${cow.eartag}</span>` : ''}
                        ${locoBadge}
                        <span style="font-size:0.70rem; font-weight:700; padding:2px 7px; border-radius:4px; ${
                            cow.behavior_code === 'feeding' ? 'background:rgba(245,158,11,0.22); color:#fbbf24; border:1px solid #f59e0b;' :
                            cow.behavior_code === 'lying' ? 'background:rgba(168,85,247,0.22); color:#c084fc; border:1px solid #a855f7;' :
                            cow.behavior_code === 'walking' ? 'background:rgba(14,165,233,0.20); color:#38bdf8; border:1px solid #0ea5e9;' :
                            'background:rgba(16,185,129,0.20); color:#34d399; border:1px solid #10b981;'
                        }">
                            ${
                                cow.behavior_code === 'feeding' ? '🌾 ĐANG ĂN CỎ / MÁNG' :
                                cow.behavior_code === 'lying' ? '🛏️ ĐANG NẰM NGHỈ' :
                                cow.behavior_code === 'walking' ? '🚶 ĐANG ĐI LẠI' :
                                '🧍 ĐANG ĐỨNG YÊN'
                            }
                        </span>
                        ${isFocused ? '<span style="font-size:0.65rem; background:var(--accent-cyan); color:#000; font-weight:800; padding:1px 5px; border-radius:3px">🎯 ĐANG SOI</span>' : ''}
                    </div>
                    <div style="font-size:0.95rem; font-weight:800; color:${scoreColor}">
                        ${cow.health_score || 95}<span style="font-size:0.65rem; color:var(--text-sub)">/100</span>
                    </div>
                </div>

                <!-- Dwell Time Breakdown -->
                <div style="display:flex; justify-content:space-between; font-size:0.67rem; color:var(--text-sub); margin-bottom:5px; background:rgba(0,0,0,0.30); padding:4px 8px; border-radius:4px; border:1px solid rgba(255,255,255,0.06)">
                    <span>🌾 Ăn: <strong style="color:var(--amber-400)">${cow.dwell_sec?.feeding || 0}s</strong></span>
                    <span>🛏️ Nằm: <strong style="color:#c084fc">${cow.dwell_sec?.lying || 0}s</strong></span>
                    <span>🧍 Đứng: <strong style="color:var(--emerald-400)">${cow.dwell_sec?.standing || 0}s</strong></span>
                    <span>🚶 Đi: <strong style="color:var(--cyan-400)">${cow.dwell_sec?.walking || 0}s</strong></span>
                </div>

                <div style="font-size:0.75rem; margin-bottom:4px; font-weight:600; color:${scoreColor}">
                    ${cow.health_label || '🟢 Khỏe mạnh'}
                </div>

                <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px; flex-wrap:wrap">
                    ${cow.mastitis_status === 'mastitis' 
                        ? '<span style="font-size:0.68rem; font-weight:700; padding:2px 6px; border-radius:4px; background:rgba(255,50,50,0.22); border:1px solid rgba(255,50,50,0.6); color:#ff4466">⚠️ CẢNH BÁO VIÊM VÚ</span>' 
                        : '<span style="font-size:0.68rem; font-weight:600; padding:2px 6px; border-radius:4px; background:rgba(0,255,150,0.15); border:1px solid rgba(0,255,150,0.3); color:#00ff96">🥛 Bầu vú khỏe mạnh</span>'}
                    <span style="font-size:0.68rem; font-weight:700; color:${cow.mastitis_status === 'mastitis' ? '#ffaa00' : 'var(--accent-cyan)'}">
                        🥛 Sữa: ${cow.est_milk_yield_liters || 28.5}L/ngày
                    </span>
                </div>

                ${cow.heat_risk_level && cow.heat_risk_level !== 'unknown' ? `<div style="font-size:0.68rem; color:#ffb000; margin-bottom:5px">🌡️ ${cow.heat_risk_label} · THI ${cow.heat_thi}</div>` : ''}
                ${conditionText ? `<div style="font-size:0.65rem; color:var(--text-sub); margin-bottom:5px">Dấu hiệu theo dõi: ${conditionText}</div>` : ''}

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; font-size:0.68rem; color:var(--text-sub); margin-bottom:6px; background:rgba(0,0,0,0.25); padding:6px; border-radius:4px">
                    <div>📐 Góc lưng: <strong style="color:#fff">${cow.back_arch_angle || 172}°</strong></div>
                    <div>🐮 Góc đầu: <strong style="color:${(cow.head_dev_angle || 45) >= 53 ? 'var(--amber-400)' : 'var(--emerald-400)'}">${cow.head_angle_012 || 135}°</strong></div>
                    <div>🐾 Chân đau: <strong style="color:${cow.limping_leg && cow.limping_leg !== 'none' ? '#ff4466' : '#fff'}">${cow.limping_leg && cow.limping_leg !== 'none' ? cow.limping_leg : 'Không'}</strong></div>
                    <div>🚶 Bước đi: <strong style="color:#fff">${cow.willingness_to_walk ? cow.willingness_to_walk.split('(')[0].trim() : 'Tự do'}</strong></div>
                </div>

                <div style="font-size:0.68rem; color:var(--text-muted); line-height:1.3">
                    💡 Khuyến nghị: <span style="color:#fff">${cow.recommendation || 'Bình thường'}</span>
                    ${cow.cornell_treatment && cow.locomotion_score > 0 ? `<div style="color:var(--accent-cyan); font-size:0.65rem; margin-top:3px">🩺 Phác đồ Cornell: ${cow.cornell_treatment}</div>` : ''}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = focusHeaderHtml + cardsHtml;
}

async function saveHeatEnvironment() {
    const temp = Number(document.getElementById('ambientTemp')?.value);
    const humidity = Number(document.getElementById('ambientHumidity')?.value);
    if (!Number.isFinite(temp) || !Number.isFinite(humidity)) {
        alert('Hãy nhập đủ nhiệt độ (°C) và độ ẩm (%).');
        return;
    }
    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ambient_temperature_c: temp, ambient_humidity_pct: humidity, heat_stress_enabled: true})
        });
        await fetchState();
    } catch (err) {
        alert('Không cập nhật được dữ liệu môi trường: ' + err.message);
    }
}

let modelFilterCategory = 'all';
let modelSearchQuery = '';

function setModelCategoryFilter(category) {
    modelFilterCategory = category;
    renderModelList();
}

function filterModelSearch(query) {
    modelSearchQuery = query.toLowerCase().trim();
    renderModelList();
}

// 3. Model & Video Rendering
function renderModelList() {
    const container = document.getElementById('modelListContainer');
    if (!container || !state.presets) return;

    const poseList = (state.presets['pose'] || []).filter(m => !modelSearchQuery || m.name.toLowerCase().includes(modelSearchQuery));
    const detectList = (state.presets['detect'] || []).filter(m => !modelSearchQuery || m.name.toLowerCase().includes(modelSearchQuery));
    const segList = (state.presets['seg'] || []).filter(m => !modelSearchQuery || m.name.toLowerCase().includes(modelSearchQuery));
    const depthList = (state.presets['depth'] || []).filter(m => !modelSearchQuery || m.name.toLowerCase().includes(modelSearchQuery));

    const showAll = modelFilterCategory === 'all';
    const showPose = showAll || modelFilterCategory === 'pose';
    const showDetect = showAll || modelFilterCategory === 'detect';
    const showSeg = showAll || modelFilterCategory === 'seg';
    const showDepth = showAll || modelFilterCategory === 'depth';

    container.innerHTML = `
        <!-- BỘ LỌC DANH MỤC & TÌM KIẾM NHANH -->
        <div style="margin-bottom:10px; position:sticky; top:0; background:#080808; z-index:10; padding:2px 0 8px; border-bottom:1px solid #222">
            <input type="text" placeholder="Tìm kiếm model (depth, seg, pose, v8.7, v6.3...)" 
                   value="${modelSearchQuery}" oninput="filterModelSearch(this.value)"
                   style="width:100%; padding:6px 10px; font-size:0.72rem; background:#000; border:1px solid #333; color:#fff; margin-bottom:6px; outline:none; font-family:var(--font-mono)">
            
            <div style="display:flex; gap:3px; flex-wrap:wrap">
                <button class="btn-opt ${modelFilterCategory === 'all' ? 'active' : ''}" style="padding:4px 6px; font-size:0.65rem" onclick="setModelCategoryFilter('all')">TẤT CẢ</button>
                <button class="btn-opt ${modelFilterCategory === 'depth' ? 'active' : ''}" style="padding:4px 6px; font-size:0.65rem" onclick="setModelCategoryFilter('depth')">DEPTH 3D (${(state.presets['depth']||[]).length})</button>
                <button class="btn-opt ${modelFilterCategory === 'seg' ? 'active' : ''}" style="padding:4px 6px; font-size:0.65rem" onclick="setModelCategoryFilter('seg')">SEG (${(state.presets['seg']||[]).length})</button>
                <button class="btn-opt ${modelFilterCategory === 'pose' ? 'active' : ''}" style="padding:4px 6px; font-size:0.65rem" onclick="setModelCategoryFilter('pose')">POSE (${(state.presets['pose']||[]).length})</button>
                <button class="btn-opt ${modelFilterCategory === 'detect' ? 'active' : ''}" style="padding:4px 6px; font-size:0.65rem" onclick="setModelCategoryFilter('detect')">DETECT (${(state.presets['detect']||[]).length})</button>
            </div>
        </div>

        ${showDepth ? `
        <!-- 4. MÔ HÌNH DEPTH ESTIMATION (ĐỘ SÂU 3D) -->
        <div style="margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid #222">
            <div style="font-size:0.72rem; font-weight:800; color:var(--gold-bright); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; letter-spacing:0.04em">
                <span>MÔ HÌNH DEPTH ESTIMATION (3D)</span>
                <span class="tag" style="background:#111; color:var(--gold-bright); border:1px solid #333">YOLO26-DEPTH</span>
            </div>
            ${depthList.length === 0 ? '<div style="color:var(--text-tertiary); font-size:0.68rem; padding:4px">Không tìm thấy model phù hợp</div>' : ''}
            ${depthList.map(m => {
                const isActive = (state.depth_model_path && state.depth_model_path.includes(m.path)) || (state.depth_model_name && state.depth_model_name.includes(m.name));
                return `
                    <div class="card-item ${isActive ? 'active' : ''}" onclick="selectModel('${m.id}', '${m.path.replace(/\\/g, '\\\\')}', ${m.default_imgsz || 640}, 'depth')">
                        <div style="display:flex; flex-direction:column; gap:2px">
                            <div style="font-weight:700; color:${isActive ? 'var(--gold-bright)' : '#fff'}; font-size:0.74rem">${m.name}</div>
                            <div style="color:var(--text-tertiary); font-size:0.62rem; font-family:var(--font-mono)">${m.exists ? `[SẴN SÀNG] ${m.size_mb} MB` : '[CHƯA CÓ FILE]'}</div>
                        </div>
                        <span class="tag">${m.tag}</span>
                    </div>
                `;
            }).join('')}
        </div>
        ` : ''}

        ${showSeg ? `
        <!-- 3. MÔ HÌNH SEGMENTATION (MẶT NẠ) -->
        <div style="margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid #222">
            <div style="font-size:0.72rem; font-weight:800; color:var(--gold-bright); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; letter-spacing:0.04em">
                <span>MÔ HÌNH SEGMENTATION (MẶT NẠ BÒ)</span>
                <span class="tag" style="background:#111; color:var(--gold-bright); border:1px solid #333">POLYGON MASK</span>
            </div>
            ${segList.length === 0 ? '<div style="color:var(--text-tertiary); font-size:0.68rem; padding:4px">Không tìm thấy model phù hợp</div>' : ''}
            ${segList.map(m => {
                const isActive = (state.seg_model_path && state.seg_model_path.includes(m.path)) || (state.seg_model_name && state.seg_model_name.includes(m.name));
                return `
                    <div class="card-item ${isActive ? 'active' : ''}" onclick="selectModel('${m.id}', '${m.path.replace(/\\/g, '\\\\')}', ${m.default_imgsz || 640}, 'seg')">
                        <div style="display:flex; flex-direction:column; gap:2px">
                            <div style="font-weight:700; color:${isActive ? 'var(--gold-bright)' : '#fff'}; font-size:0.74rem">${m.name}</div>
                            <div style="color:var(--text-tertiary); font-size:0.62rem; font-family:var(--font-mono)">${m.exists ? `[SẴN SÀNG] ${m.size_mb} MB` : '[CHƯA CÓ FILE]'}</div>
                        </div>
                        <span class="tag">${m.tag}</span>
                    </div>
                `;
            }).join('')}
        </div>
        ` : ''}

        ${showPose ? `
        <!-- 1. BẢNG CHỌN MODEL POSE -->
        <div style="margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid #222">
            <div style="font-size:0.72rem; font-weight:800; color:var(--gold-bright); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; letter-spacing:0.04em">
                <span>MÔ HÌNH POSE (16 KHỚP GIẢI PHẪU)</span>
                <span class="tag" style="background:#111; color:var(--gold-bright); border:1px solid #333">16 KEYPOINTS</span>
            </div>
            ${poseList.length === 0 ? '<div style="color:var(--text-tertiary); font-size:0.68rem; padding:4px">Không tìm thấy model phù hợp</div>' : ''}
            ${poseList.map(m => {
                const isActive = (state.pose_model_path && state.pose_model_path.includes(m.path)) || (state.pose_model_name && state.pose_model_name.includes(m.name));
                return `
                    <div class="card-item ${isActive ? 'active' : ''}" onclick="selectModel('${m.id}', '${m.path.replace(/\\/g, '\\\\')}', ${m.default_imgsz || 640}, 'pose')">
                        <div style="display:flex; flex-direction:column; gap:2px">
                            <div style="font-weight:700; color:${isActive ? 'var(--gold-bright)' : '#fff'}; font-size:0.74rem">${m.name}</div>
                            <div style="color:var(--text-tertiary); font-size:0.62rem; font-family:var(--font-mono)">${m.exists ? `[SẴN SÀNG] ${m.size_mb} MB` : '[CHƯA CÓ FILE]'}</div>
                        </div>
                        <span class="tag">${m.tag}</span>
                    </div>
                `;
            }).join('')}
        </div>
        ` : ''}

        ${showDetect ? `
        <!-- 2. BẢNG CHỌN MODEL DETECT -->
        <div style="margin-bottom:10px">
            <div style="font-size:0.72rem; font-weight:800; color:var(--gold-bright); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; letter-spacing:0.04em">
                <span>MÔ HÌNH DETECTION (HỘP BÒ)</span>
                <span class="tag" style="background:#111; color:var(--gold-bright); border:1px solid #333">HIGH RECALL</span>
            </div>
            ${detectList.length === 0 ? '<div style="color:var(--text-tertiary); font-size:0.68rem; padding:4px">Không tìm thấy model phù hợp</div>' : ''}
            ${detectList.map(m => {
                const isActive = (state.detect_model_path && state.detect_model_path.includes(m.path)) || (state.detect_model_name && state.detect_model_name.includes(m.name));
                return `
                    <div class="card-item ${isActive ? 'active' : ''}" onclick="selectModel('${m.id}', '${m.path.replace(/\\/g, '\\\\')}', ${m.default_imgsz || 640}, 'detect')">
                        <div style="display:flex; flex-direction:column; gap:2px">
                            <div style="font-weight:700; color:${isActive ? 'var(--gold-bright)' : '#fff'}; font-size:0.74rem">${m.name}</div>
                            <div style="color:var(--text-tertiary); font-size:0.62rem; font-family:var(--font-mono)">${m.exists ? `[SẴN SÀNG] ${m.size_mb} MB` : '[CHƯA CÓ FILE]'}</div>
                        </div>
                        <span class="tag">${m.tag}</span>
                    </div>
                `;
            }).join('')}
        </div>
        ` : ''}
    `;
}

let _showAllVideos = false;
let _lastActiveVideoName = '';

function toggleShowAllVideos() {
    _showAllVideos = !_showAllVideos;
    renderVideoList();
}

function updatePlayerHeader(videoName) {
    if (!videoName) return;
    const headerEl = document.getElementById('headerVideoName');
    if (headerEl) headerEl.innerText = videoName;
    const exportEl = document.getElementById('exportCurrentVideoName');
    if (exportEl) exportEl.innerText = videoName;
}

function highlightActiveVideo(pathOrName) {
    if (!pathOrName) return;
    const items = document.querySelectorAll('#videoListContainer .card-item');
    items.forEach(el => {
        const p = el.getAttribute('data-path') || '';
        const n = el.getAttribute('data-name') || '';
        const isActive = (p === pathOrName) || (pathOrName.includes(n)) || (n && pathOrName.endsWith(n));
        if (isActive) {
            el.classList.add('active');
        } else {
            el.classList.remove('active');
        }
    });
}

function renderVideoList() {
    const container = document.getElementById('videoListContainer');
    if (!container || !state.videos) return;

    const allVideos = state.videos;
    const MAX_INITIAL = 35;
    const displayVideos = _showAllVideos ? allVideos : allVideos.slice(0, MAX_INITIAL);
    const remainingCount = allVideos.length - MAX_INITIAL;

    const cardsHtml = displayVideos.map(v => {
        const isActive = state.current_video_path && (state.current_video_path === v.path || state.current_video_path.includes(v.name));
        const isLong = v.is_long || v.size_mb >= 50;
        const durText = v.duration_str ? ` • ⏱️ ${v.duration_str}` : '';
        const badge = isLong ? `<span class="tag" style="background:rgba(255, 170, 0, 0.2); color:#ffaa00; border:1px solid rgba(255,170,0,0.4); font-weight:700; margin-right:6px">🔥 VIDEO DÀI</span>` : '';
        const safePath = v.path.replace(/\\/g, '\\\\').replace(/"/g, '&quot;');
        return `
            <div class="card-item ${isActive ? 'active' : ''}" data-path="${safePath}" data-name="${v.name}" onclick="selectVideo('${safePath}')">
                <div>
                    <div style="font-weight:700">${v.name}</div>
                    <div style="color:var(--text-muted); font-size:0.65rem">${v.folder} • ${v.size_mb} MB${durText}</div>
                </div>
                <div style="display:flex; align-items:center">
                    ${badge}
                    <span class="tag" style="background:rgba(0, 242, 254, 0.15); color:var(--accent-cyan)">▶ PHÁT</span>
                </div>
            </div>
        `;
    }).join('');

    let expandHtml = '';
    if (remainingCount > 0) {
        if (!_showAllVideos) {
            expandHtml = `
                <div style="text-align:center; padding:8px">
                    <button class="btn-ctrl" onclick="toggleShowAllVideos()" style="width:100%; justify-content:center; font-size:0.72rem; color:var(--cyan-400)">
                        📂 Xem toàn bộ kho clip dữ liệu (+${remainingCount} video)
                    </button>
                </div>
            `;
        } else {
            expandHtml = `
                <div style="text-align:center; padding:8px">
                    <button class="btn-ctrl" onclick="toggleShowAllVideos()" style="width:100%; justify-content:center; font-size:0.72rem; color:var(--text-muted)">
                        Thu gọn danh sách video
                    </button>
                </div>
            `;
        }
    }

    container.innerHTML = cardsHtml + expandHtml;
}

// 4. API Calls & 2-Way Sync
async function setMode(mode) {
    state.mode = mode;

    if (mode === 'all_in_one') {
        state.layer_mask = state.layer_mask !== undefined ? state.layer_mask : false;
        state.layer_skeleton = true;
        state.layer_box = true;
        state.layer_id = true;
    } else if (mode === 'pose') {
        state.layer_mask = false;
        state.layer_skeleton = true;
        state.layer_box = true;
        state.layer_id = true;
    } else if (mode === 'detect') {
        state.layer_mask = false;
        state.layer_skeleton = false;
        state.layer_box = true;
        state.layer_id = true;
    } else if (mode === 'seg') {
        state.layer_mask = true;
        state.layer_skeleton = false;
        state.layer_box = true;
        state.layer_id = true;
    } else if (mode === 'depth') {
        state.layer_mask = false;
        state.layer_skeleton = false;
        state.layer_box = false;
        state.layer_id = false;
    }

    updateModeTabs();
    updateToggleChips();
    renderModelList();

    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = `🔄 Đang kích hoạt chế độ: ${mode.toUpperCase()}...`;

    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: state.mode,
                layer_mask: state.layer_mask,
                layer_skeleton: state.layer_skeleton,
                layer_box: state.layer_box,
                layer_id: state.layer_id
            })
        });
        if (notice) notice.innerText = `⚡ Đã bật chế độ: ${mode.toUpperCase()}!`;
    } catch (err) {
        console.error('Lỗi cập nhật chế độ:', err);
        if (notice) notice.innerText = `❌ Lỗi đổi chế độ: ${err.message}`;
    }
    fetchState();
}

async function toggleLayer(layerName) {
    const newVal = !state[layerName];
    state[layerName] = newVal;

    updateToggleChips();

    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                [layerName]: newVal,
                layer_mask: state.layer_mask,
                layer_skeleton: state.layer_skeleton,
                layer_obb: state.layer_obb,
                layer_box: state.layer_box,
                layer_id: state.layer_id,
                layer_depth: state.layer_depth,
                layer_eartag: state.layer_eartag,
                layer_behavior: state.layer_behavior,
                show_hud_banner: state.show_hud_banner
            })
        });
        const layerLabels = {
            'layer_obb': '📐 Hộp Xoay OBB (Nghiêng)',
            'layer_mask': '🔮 Mặt Nạ (Segment)',
            'layer_skeleton': '🦴 Khung Xương (Pose)',
            'layer_box': '🎯 Hộp Vuông (Box)',
            'layer_id': '🏷️ Mã ID Tracking',
            'layer_health': '🩺 Thẻ Sức Khỏe & Dáng Đi',
            'layer_behavior': '🌾 Hành Động (Ăn/Đứng/Nằm)',
            'layer_eartag': '🏷️ Thẻ Tai Bò (Ear Tag)',
            'layer_depth': '🌊 Lớp Phủ Độ Sâu 3D',
            'show_hud_banner': '📊 Bảng Chữ Trên Video'
        };
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `⚡ ${layerLabels[layerName] || layerName}: ${newVal ? 'BẬT (ON)' : 'TẮT (OFF)'}`;
    } catch (err) {
        console.error('Lỗi cập nhật lớp hiển thị:', err);
    }
}

async function selectModel(id, path, defaultImgsz, modelType = null) {
    const notice = document.getElementById('statusNotice');
    notice.innerText = '⏳ Đang nạp mô hình...';
    try {
        const res = await fetch('/api/select_model', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model_id: id,
                path: path,
                mode: state.mode,
                model_type: modelType,
                imgsz: defaultImgsz
            })
        });
        const data = await res.json();
        notice.innerText = `✅ Đã kích hoạt: ${data.model_name || 'Mô hình'}`;
        fetchState();
    } catch (err) {
        notice.innerText = `❌ Lỗi: ${err.message}`;
    }
}

function resetExportUI() {
    const progressBox = document.getElementById('exportProgressBox');
    const linkContainer = document.getElementById('exportDownloadLinkContainer');
    const btnFullExport = document.getElementById('btnFullExport');
    if (progressBox) progressBox.style.display = 'none';
    if (linkContainer) linkContainer.style.display = 'none';
    if (btnFullExport) btnFullExport.innerHTML = `<span>📥 BẮT ĐẦU XUẤT VIDEO AI (.MP4)</span>`;
}

async function selectVideo(path) {
    state.current_video_path = path;
    highlightActiveVideo(path);
    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = '🎬 Đang chuyển video...';
    try {
        const res = await fetch('/api/select_video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: path })
        });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
            updatePlayerHeader(player.video_name);
        }
        resetExportUI();
        if (notice) notice.innerText = '✅ Đang Live Video!';
    } catch (err) {
        if (notice) notice.innerText = `❌ Lỗi: ${err.message}`;
    }
}

async function applyPreset(presetType) {
    document.querySelectorAll('.btn-preset').forEach(b => b.classList.remove('active'));
    let conf = 0.22, conf_kpt = 0.18, iou = 0.60;

    if (presetType === 'max_recall') {
        document.getElementById('presetMaxRecall').classList.add('active');
        conf = 0.15; conf_kpt = 0.15; iou = 0.60;
    } else if (presetType === 'balanced') {
        document.getElementById('presetBalanced').classList.add('active');
        conf = 0.25; conf_kpt = 0.20; iou = 0.55;
    } else if (presetType === 'clean') {
        document.getElementById('presetClean').classList.add('active');
        conf = 0.35; conf_kpt = 0.25; iou = 0.45;
    }

    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conf: conf, conf_kpt: conf_kpt, iou_filter_thresh: iou })
    });
    fetchState();
}

let _sliderDebounceTimer = null;
function _debounceSetting(payload, delay = 80) {
    clearTimeout(_sliderDebounceTimer);
    _sliderDebounceTimer = setTimeout(async () => {
        try {
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (e) {}
    }, delay);
}

function setConf(val) {
    state.conf = parseFloat(val);
    document.getElementById('confVal').innerText = state.conf.toFixed(2);
    _debounceSetting({ conf: state.conf });
}

function setConfKpt(val) {
    state.conf_kpt = parseFloat(val);
    document.getElementById('confKptVal').innerText = state.conf_kpt.toFixed(2);
    _debounceSetting({ conf_kpt: state.conf_kpt });
}

function setIoU(val) {
    const num = parseFloat(val);
    state.iou_filter_thresh = num;
    document.getElementById('iouVal').innerText = num.toFixed(2);
    _debounceSetting({ iou_filter_thresh: num });
}

async function setImgsz(val) {
    state.imgsz = parseInt(val);
    document.querySelectorAll('#btnImg640, #btnImg1024, #btnImg1280, #btnImg1920').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btnImg${val}`)?.classList.add('active');
    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imgsz: parseInt(val) })
    });
}

async function setCropImgsz(val) {
    state.crop_imgsz = parseInt(val);
    document.querySelectorAll('.btn-crop-sz').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btnCrop${val}`)?.classList.add('active');
    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop_imgsz: parseInt(val) })
    });
}

async function setImageFilter(mode) {
    document.querySelectorAll('.btn-flt').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btnFilter_${mode}`)?.classList.add('active');
    state.image_filter = mode;
    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_filter: mode })
    });
}

async function toggleCropZoomPose() {
    state.crop_zoom_pose = !state.crop_zoom_pose;
    const btn = document.getElementById('btnCropZoomPose');
    if (btn) {
        if (state.crop_zoom_pose) {
            btn.style.background = 'linear-gradient(135deg, rgba(0, 242, 254, 0.25), rgba(79, 172, 254, 0.25))';
            btn.style.borderColor = 'var(--cyan-400)';
            btn.style.color = '#fff';
            btn.innerText = '🔍 Phóng To Từng Con (Crop-Zoom High-Res: ON)';
        } else {
            btn.style.background = 'rgba(255,255,255,0.05)';
            btn.style.borderColor = 'var(--border-subtle)';
            btn.style.color = 'var(--text-secondary)';
            btn.innerText = '🔍 Phóng To Từng Con (Crop-Zoom High-Res: OFF)';
        }
    }
    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop_zoom_pose: state.crop_zoom_pose })
    });
}

async function toggleTurboMode() {
    state.turbo_mode = state.turbo_mode !== false ? false : true;
    const btn = document.getElementById('btnTurboMode');
    if (btn) {
        if (state.turbo_mode) {
            btn.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.35))';
            btn.style.borderColor = '#10b981';
            btn.style.color = '#fff';
            btn.innerText = '⚡ Chế Độ Siêu Tốc (Turbo 45-60 FPS: BẬT)';
        } else {
            btn.style.background = 'rgba(255,255,255,0.05)';
            btn.style.borderColor = 'var(--border-subtle)';
            btn.style.color = 'var(--text-secondary)';
            btn.innerText = '⚡ Chế Độ Siêu Tốc (Turbo 45-60 FPS: TẮT)';
        }
    }
    await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turbo_mode: state.turbo_mode })
    });
}

async function resetCowCounter() {
    await fetch('/api/reset_counter', { method: 'POST' });
    fetchState();
}

async function uploadAndLive(file) {
    if (!file) return;
    const notice = document.getElementById('statusNotice');
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    if (notice) notice.innerText = `⏳ Đang tải lên: ${file.name} (${sizeMb} MB)...`;

    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload_video', { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok && data.status === 'success') {
            resetExportUI();
            if (notice) notice.innerText = `✅ Đang phát: ${file.name}`;
            state.current_video_path = data.path;
            if (data.state) {
                player = { ...player, ...data.state };
                updatePlayerHeader(player.video_name);
            }
            highlightActiveVideo(data.path);
            fetchState();
        } else {
            if (notice) notice.innerText = `❌ Lỗi: ${data.message || 'Không thể nạp video'}`;
        }
    } catch (err) {
        if (notice) notice.innerText = `❌ Lỗi kết nối: ${err.message}`;
    }
}

// ============================================================================
// 7. VIDEO RECORDING, SNAPSHOT & SERVER EXPORT CONTROLLERS
// ============================================================================

let isRecording = false;
let mediaRecorder = null;
let recordedChunks = [];
let recordTimerInterval = null;
let recordSeconds = 0;
let drawCanvasInterval = null;

function toggleLiveRecording() {
    if (!isRecording) {
        startLiveRecording();
    } else {
        stopLiveRecording();
    }
}

function startLiveRecording() {
    const liveImg = document.getElementById('liveFeed');
    const canvas = document.getElementById('recorderCanvas');
    if (!liveImg || !canvas) return;

    try {
        const width = liveImg.naturalWidth || liveImg.clientWidth || 1280;
        const height = liveImg.naturalHeight || liveImg.clientHeight || 720;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Draw loop at 25 FPS
        drawCanvasInterval = setInterval(() => {
            if (liveImg.complete && liveImg.naturalWidth > 0) {
                ctx.drawImage(liveImg, 0, 0, canvas.width, canvas.height);
            }
        }, 40);

        const stream = canvas.captureStream(25);
        let mimeType = 'video/webm;codecs=vp9';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/webm';
        }

        mediaRecorder = new MediaRecorder(stream, { mimeType: mimeType, videoBitsPerSecond: 4000000 });
        recordedChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
                recordedChunks.push(e.data);
            }
        };

        mediaRecorder.onstop = () => {
            clearInterval(drawCanvasInterval);
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            
            const timestamp = new Date().toISOString().replace(/[-:T]/g, '_').slice(0, 15);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `Cow_Monitoring_AI_${state.mode}_${timestamp}.webm`;
            document.body.appendChild(a);
            a.click();
            
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 1000);

            document.getElementById('statusNotice').innerText = `✅ Đã lưu video: ${a.download}`;
        };

        mediaRecorder.start(200);
        isRecording = true;
        recordSeconds = 0;

        // Update UI to Recording State
        const btnOverlay = document.getElementById('btnRecordLive');
        const btnSidebar = document.getElementById('sidebarBtnRecord');
        const btnText = document.getElementById('btnRecordText');

        if (btnOverlay) btnOverlay.classList.add('recording-active');
        if (btnSidebar) btnSidebar.innerText = '⏹️ Dừng & Tải Đoạn Clip (00:00)';

        recordTimerInterval = setInterval(() => {
            recordSeconds++;
            const mins = String(Math.floor(recordSeconds / 60)).padStart(2, '0');
            const secs = String(recordSeconds % 60).padStart(2, '0');
            const timeStr = `${mins}:${secs}`;
            if (btnText) btnText.innerText = `⏹️ Dừng & Tải (${timeStr})`;
            if (btnSidebar) btnSidebar.innerText = `⏹️ Dừng & Tải Đoạn Clip (${timeStr})`;
        }, 1000);

        document.getElementById('statusNotice').innerText = '🔴 Đang ghi hình trực tiếp video kèm AI...';

    } catch (err) {
        console.error('Recording error:', err);
        alert('Trình duyệt không hỗ trợ ghi hình canvas: ' + err.message);
    }
}

function stopLiveRecording() {
    if (!isRecording) return;
    isRecording = false;

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
    clearInterval(recordTimerInterval);

    const btnOverlay = document.getElementById('btnRecordLive');
    const btnSidebar = document.getElementById('sidebarBtnRecord');
    const btnText = document.getElementById('btnRecordText');

    if (btnOverlay) btnOverlay.classList.remove('recording-active');
    if (btnText) btnText.innerText = '🔴 Ghi & Tải Đoạn Này (.MP4)';
    if (btnSidebar) btnSidebar.innerText = '🎥 Ghi Hình Live & Tải Về (.MP4)';
}

function takeSnapshot() {
    const liveImg = document.getElementById('liveFeed');
    const canvas = document.createElement('canvas');
    const width = liveImg.naturalWidth || liveImg.clientWidth || 1280;
    const height = liveImg.naturalHeight || liveImg.clientHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(liveImg, 0, 0, width, height);

    const timestamp = new Date().toISOString().replace(/[-:T]/g, '_').slice(0, 15);
    const link = document.createElement('a');
    link.download = `Cow_AI_Snapshot_${timestamp}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    document.getElementById('statusNotice').innerText = `📸 Đã tải ảnh chụp HD!`;
}

let exportSettings = {
    view_mode: 'overlay',
    layer_skeleton: true,
    layer_mask: false,
    layer_box: true,
    layer_id: true,
    max_frames: 0 // 0 means full video
};

function openExportStudio() {
    switchSidebarTab('export');
    const panel = document.getElementById('panelExport');
    if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        panel.classList.add('panel-highlight-glow');
        setTimeout(() => panel.classList.remove('panel-highlight-glow'), 1800);
    }
}

function setExportViewMode(vMode) {
    exportSettings.view_mode = vMode;
    ['expViewOverlay', 'expViewSplit', 'expViewBlack'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.classList.remove('active');
    });
    if (vMode === 'overlay') document.getElementById('expViewOverlay')?.classList.add('active');
    else if (vMode === 'split_screen') document.getElementById('expViewSplit')?.classList.add('active');
    else if (vMode === 'black_canvas') document.getElementById('expViewBlack')?.classList.add('active');
}

function toggleExportLayer(layerName) {
    exportSettings[layerName] = !exportSettings[layerName];
    const val = exportSettings[layerName];
    const chipMap = {
        'layer_skeleton': { chip: 'expChipSkeleton', status: 'expStatusSkeleton' },
        'layer_mask': { chip: 'expChipMask', status: 'expStatusMask' },
        'layer_box': { chip: 'expChipBox', status: 'expStatusBox' },
        'layer_id': { chip: 'expChipId', status: 'expStatusId' }
    };
    const item = chipMap[layerName];
    if (item) {
        const chipEl = document.getElementById(item.chip);
        const statusEl = document.getElementById(item.status);
        if (val) {
            chipEl?.classList.add('active');
            if (statusEl) statusEl.innerText = 'ON';
        } else {
            chipEl?.classList.remove('active');
            if (statusEl) statusEl.innerText = 'OFF';
        }
    }
}

function setExportFrames(numFrames) {
    exportSettings.max_frames = numFrames;
    ['expFramesFull', 'expFrames300', 'expFrames600'].forEach(id => {
        document.getElementById(id)?.classList.remove('active');
    });
    if (numFrames === 0) document.getElementById('expFramesFull')?.classList.add('active');
    else if (numFrames === 300) document.getElementById('expFrames300')?.classList.add('active');
    else if (numFrames === 600) document.getElementById('expFrames600')?.classList.add('active');
}

let exportPollInterval = null;

async function triggerServerExport() {
    const progressBox = document.getElementById('exportProgressBox');
    const statusLabel = document.getElementById('exportStatusLabel');
    const pctLabel = document.getElementById('exportPctLabel');
    const fill = document.getElementById('exportProgressFill');
    const linkContainer = document.getElementById('exportDownloadLinkContainer');
    const downloadBtn = document.getElementById('exportDownloadBtn');
    const btnFullExport = document.getElementById('btnFullExport');

    if (progressBox) progressBox.style.display = 'flex';
    if (linkContainer) linkContainer.style.display = 'none';
    if (statusLabel) statusLabel.innerText = 'Đang gửi yêu cầu xuất video AI tới Server...';
    if (pctLabel) pctLabel.innerText = '0%';
    if (fill) fill.style.width = '0%';
    if (btnFullExport) btnFullExport.innerHTML = `<span>⏳ Đang xuất AI (0%)...</span>`;

    if (progressBox) progressBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('statusNotice').innerText = '⏳ Đang kết xuất video AI trên GPU...';

    try {
        const payload = {
            view_mode: exportSettings.view_mode,
            mode: state.mode || 'all_in_one',
            layer_skeleton: exportSettings.layer_skeleton,
            layer_mask: exportSettings.layer_mask,
            layer_box: exportSettings.layer_box,
            layer_id: exportSettings.layer_id,
            max_frames: exportSettings.max_frames > 0 ? exportSettings.max_frames : null,
            conf: state.conf,
            conf_kpt: state.conf_kpt
        };

        const res = await fetch('/api/start_export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        if (!res.ok && data.status !== 'busy') {
            if (statusLabel) statusLabel.innerText = `❌ Lỗi: ${data.message || 'Không thể bắt đầu'}`;
            if (btnFullExport) btnFullExport.innerHTML = `<span>📥 BẮT ĐẦU XUẤT VIDEO AI (.MP4)</span>`;
            return;
        }

        if (exportPollInterval) clearInterval(exportPollInterval);

        exportPollInterval = setInterval(async () => {
            try {
                const statusRes = await fetch('/api/export_status');
                const exp = await statusRes.json();

                if (statusLabel) statusLabel.innerText = exp.status_text || 'Đang xuất video...';
                if (pctLabel) pctLabel.innerText = `${exp.progress}%`;
                if (fill) fill.style.width = `${exp.progress}%`;
                if (btnFullExport) btnFullExport.innerHTML = `<span>⏳ Đang xuất AI (${exp.progress}%)...</span>`;

                if (!exp.active && exp.progress === 100 && exp.download_url) {
                    clearInterval(exportPollInterval);
                    if (linkContainer) linkContainer.style.display = 'block';
                    if (downloadBtn) {
                        downloadBtn.href = exp.download_url;
                        downloadBtn.innerText = `⬇️ BẤM VÀO ĐÂY ĐỂ TẢI: ${exp.filename}`;
                    }
                    if (btnFullExport) btnFullExport.innerHTML = `<span>✅ Đã Xuất Xong! Bấm Để Xuất Lại</span>`;
                    
                    // Auto trigger download to browser
                    const autoA = document.createElement('a');
                    autoA.href = exp.download_url;
                    autoA.download = exp.filename;
                    document.body.appendChild(autoA);
                    autoA.click();
                    setTimeout(() => {
                        if (document.body.contains(autoA)) document.body.removeChild(autoA);
                    }, 1500);
                    
                    document.getElementById('statusNotice').innerText = `🎉 Đã xuất & tải video thành công: ${exp.filename}`;
                } else if (!exp.active && exp.error) {
                    clearInterval(exportPollInterval);
                    if (statusLabel) statusLabel.innerText = `❌ Lỗi: ${exp.error}`;
                    if (btnFullExport) btnFullExport.innerHTML = `<span>📥 BẮT ĐẦU XUẤT VIDEO AI (.MP4)</span>`;
                }
            } catch (pErr) {
                console.warn('Poll error:', pErr);
            }
        }, 800);

    } catch (err) {
        if (statusLabel) statusLabel.innerText = `❌ Lỗi kết nối: ${err.message}`;
        if (btnFullExport) btnFullExport.innerHTML = `<span>📥 BẮT ĐẦU XUẤT VIDEO AI (.MP4)</span>`;
    }
}

function downloadRawVideo() {
    window.open('/api/download_raw_video', '_blank');
}

// =============================================================================
// 9. INTERACTIVE KEYPOINT EDITOR & CONTINUAL ACTIVE LEARNING MODULE
//    (IDENTICAL EXPERIENCE & CAPABILITIES TO WEB ANNOTATOR TOOL)
// =============================================================================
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

let editor = {
    isOpen: false,
    mode: 'pose', // 'pose' or 'detect'
    image: new Image(),
    rawBase64: '',
    imgWidth: 1280,
    imgHeight: 720,
    objects: [],
    selectedCowIdx: 0,
    selectedKptId: 0,
    zoom: 1.0,
    panX: 0,
    panY: 0,
    isDraggingKpt: false,
    isPanning: false,
    draggedKpt: null,
    lastMouseX: 0,
    lastMouseY: 0,
    canvas: null,
    ctx: null,
    historyStack: [],

    // Detect mode variables
    isDrawingNewBox: false,
    drawStartPos: { x: 0, y: 0 },
    drawCurrentPos: { x: 0, y: 0 },
    isDraggingBox: false,
    boxDragStart: { x: 0, y: 0 },
    isResizingBox: false,
    resizeHandle: null,
    autoSave: false,
    autoSaveTimer: null
};

function getActiveEditorCow() {
    if (!editor.objects || editor.objects.length === 0) {
        editor.objects = [{
            id: 1,
            box: [editor.imgWidth * 0.2, editor.imgHeight * 0.2, editor.imgWidth * 0.8, editor.imgHeight * 0.8],
            angle: 0.0,
            keypoints: Array.from({ length: 16 }, (_, i) => ({ id: i, name: `kpt_${i}`, x: 0, y: 0, v: 0 }))
        }];
        editor.selectedCowIdx = 0;
    }
    if (editor.selectedCowIdx >= editor.objects.length) {
        editor.selectedCowIdx = Math.max(0, editor.objects.length - 1);
    }
    const cur = editor.objects[editor.selectedCowIdx];
    if (cur.angle === undefined || cur.angle === null) cur.angle = 0.0;
    return cur;
}

function setEditorMode(mode, doRedraw = true) {
    editor.mode = mode === 'detect' ? 'detect' : 'pose';

    // 1. Update Mode Switcher Buttons
    const btnPose = document.getElementById('btnModePose');
    const btnDetect = document.getElementById('btnModeDetect');
    if (btnPose) {
        if (editor.mode === 'pose') {
            btnPose.classList.add('active');
            btnPose.classList.remove('mode-detect');
        } else {
            btnPose.classList.remove('active');
        }
    }
    if (btnDetect) {
        if (editor.mode === 'detect') {
            btnDetect.classList.add('active', 'mode-detect');
        } else {
            btnDetect.classList.remove('active', 'mode-detect');
        }
    }

    // 2. Update Header Brand & Subtitle
    const titleEl = document.getElementById('editorModalTitle');
    const subEl = document.getElementById('editorStorageSub');
    const btnSwap = document.getElementById('btnSwapPoseLR');
    const btnAdd = document.getElementById('btnAddCowBox');
    const btnSave = document.getElementById('btnEditorSave');
    const btnLearn = document.getElementById('btnEditorLearn');
    const listTitle = document.getElementById('editorListPanelTitle');

    if (editor.mode === 'detect') {
        if (titleEl) titleEl.innerText = 'Vẽ Khung Detect & Xoay Hộp Bò';
        if (subEl) subEl.innerHTML = 'Lưu riêng vào <code>data/active/detect_framcai_tien</code>';
        if (btnSwap) btnSwap.style.display = 'none';
        if (btnAdd) btnAdd.innerText = '+ Vẽ Khung';
        if (btnSave) btnSave.innerText = 'Lưu Khung Detect';
        if (btnLearn) btnLearn.innerText = 'Lưu & Tự Học Detect';
        if (listTitle) listTitle.innerText = 'Danh Sách Khung Detect';
    } else {
        if (titleEl) titleEl.innerText = 'Hiệu Chỉnh Keypoint 16 Khớp';
        if (subEl) subEl.innerHTML = 'Lưu vào <code>data/active/framcai_tien</code>';
        if (btnSwap) btnSwap.style.display = 'inline-flex';
        if (btnAdd) btnAdd.innerText = '+ Thêm Bò';
        if (btnSave) btnSave.innerText = 'Lưu Khung Hình';
        if (btnLearn) btnLearn.innerText = 'Lưu & Tự Học';
        if (listTitle) listTitle.innerText = 'Danh Sách Bò';
    }

    // 3. Toggle Sidebar Panels
    const panelPoseKpts = document.getElementById('panelPoseKeypoints');
    const panelPoseVis = document.getElementById('panelPoseVisibility');
    const panelDetect = document.getElementById('panelDetectControls');
    const detectToolbar = document.getElementById('detectAngleToolbar');

    if (panelPoseKpts) panelPoseKpts.style.display = editor.mode === 'pose' ? 'block' : 'none';
    if (panelPoseVis) panelPoseVis.style.display = editor.mode === 'pose' ? 'block' : 'none';
    if (panelDetect) panelDetect.style.display = editor.mode === 'detect' ? 'block' : 'none';
    if (detectToolbar) detectToolbar.style.display = editor.mode === 'detect' ? 'inline-flex' : 'none';

    // 4. Update Canvas Hint
    const hint = document.getElementById('editorCanvasHint');
    if (hint) {
        if (editor.mode === 'detect') {
            hint.innerHTML = '🖱️ Kéo chuột: Vẽ hộp mới (chụp màn hình) · 🔄 Lăn chuột: Xoay hộp Trái/Phải · ✥ Kéo tâm: Di chuyển · ⤢ Kéo góc: Phóng to/Thu nhỏ · Ctrl+Lăn chuột: Phóng to màn hình';
        } else {
            hint.innerHTML = 'Kéo chuột để di chuyển điểm · Click phải / Space = đổi trạng thái · A/S = chuyển điểm · Z/X = chuyển bò';
        }
    }

    // 5. Update UI Controls
    renderInstanceTabs();
    if (editor.mode === 'detect') {
        renderDetectControls();
    } else {
        renderKeypointList();
    }

    if (doRedraw) {
        drawEditor();
    }
}

function openEditorWithMode(mode = 'pose') {
    openKeypointEditor(mode);
}

async function openKeypointEditor(targetMode = null) {
    if (targetMode) {
        editor.mode = targetMode === 'detect' ? 'detect' : 'pose';
    }
    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = '⏸️ Đang tạm dừng video & trích xuất frame HD...';

    try {
        const res = await fetch('/api/pause_frame');
        const data = await res.json();

        if (data.status !== 'success' || !data.image_base64) {
            alert('Không thể chụp khung hình hiện tại: ' + (data.message || 'Lỗi'));
            return;
        }

        editor.rawBase64 = data.image_base64;
        editor.imgWidth = data.width || 1280;
        editor.imgHeight = data.height || 720;
        editor.objects = data.objects || [];
        editor.selectedCowIdx = 0;
        editor.selectedKptId = 0;
        editor.historyStack = [];

        // Ensure keypoint list format conforms to 16 keypoints and angle is set
        editor.objects.forEach((obj, idx) => {
            if (obj.angle === undefined || obj.angle === null) {
                obj.angle = 0.0;
            }
            if (!obj.keypoints || obj.keypoints.length === 0) {
                obj.keypoints = Array.from({ length: 16 }, (_, i) => ({ id: i, name: `kpt_${i}`, x: 0, y: 0, v: 0 }));
            }
        });

        // Restore Auto-save setting if saved
        const savedAuto = localStorage.getItem('cow_editor_autosave');
        if (savedAuto !== null) {
            editor.autoSave = savedAuto === '1';
        }
        const chkAuto = document.getElementById('chkAutoSave');
        if (chkAuto) chkAuto.checked = editor.autoSave;

        // Show Modal
        const backdrop = document.getElementById('editorModalBackdrop');
        if (backdrop) backdrop.style.display = 'flex';
        editor.isOpen = true;

        // Initialize Canvas
        editor.canvas = document.getElementById('editorCanvas');
        editor.ctx = editor.canvas.getContext('2d');

        // Load image
        editor.image.onload = () => {
            initCanvasEvents();
            resetCanvasZoom();
            setEditorMode(editor.mode, false);
            renderInstanceTabs();
            if (editor.mode === 'detect') {
                renderDetectControls();
            } else {
                renderKeypointList();
            }
            drawEditor();
        };
        editor.image.src = editor.rawBase64;

        if (notice) notice.innerText = editor.mode === 'detect' ? '📦 Đã vào chế độ vẽ khung Detect!' : '🛠️ Đã vào chế độ chỉnh sửa Keypoint!';
    } catch (err) {
        console.error('Failed to open editor:', err);
        alert('Lỗi nạp frame editor: ' + err.message);
    }
}

function closeKeypointEditor(resumeStream = true) {
    const backdrop = document.getElementById('editorModalBackdrop');
    if (backdrop) backdrop.style.display = 'none';
    editor.isOpen = false;

    if (resumeStream) {
        fetch('/api/resume_stream', { method: 'POST' }).catch(() => {});
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = '▶️ Đã tiếp tục phát video!';
    }
}

function renderInstanceTabs() {
    const listEl = document.getElementById('editorInstanceList');
    const selectEl = document.getElementById('editorCowSelect');
    const badgeEl = document.getElementById('currentCowBadge');
    const labelEl = document.getElementById('editorCowLabel');

    if (listEl) listEl.innerHTML = '';
    if (selectEl) selectEl.innerHTML = '';

    editor.objects.forEach((cow, idx) => {
        const count = cow.keypoints ? cow.keypoints.filter(k => k.v > 0).length : 0;
        const isActive = idx === editor.selectedCowIdx;
        const w = cow.box ? Math.round(Math.max(1, cow.box[2] - cow.box[0])) : 0;
        const h = cow.box ? Math.round(Math.max(1, cow.box[3] - cow.box[1])) : 0;
        const angle = Math.round((cow.angle || 0) * 10) / 10;

        // Render tab button in sidebar
        if (listEl) {
            const tab = document.createElement('div');
            tab.className = `editor-instance-tab ${isActive ? 'active' : ''}`;
            tab.onclick = () => selectCowInstance(idx);
            if (editor.mode === 'detect') {
                tab.innerHTML = `📦 Bò #${idx + 1} (${w}×${h} | ${angle}°)`;
            } else {
                tab.innerHTML = `🐄 Con bò #${idx + 1} (${count}/16)`;
            }
            listEl.appendChild(tab);
        }

        // Render option in header dropdown
        if (selectEl) {
            const opt = document.createElement('option');
            opt.value = idx;
            if (editor.mode === 'detect') {
                opt.innerText = `Bò #${idx + 1} (${w}×${h} px, ${angle}°)`;
            } else {
                opt.innerText = `Bò #${idx + 1} (${count}/16 khớp)`;
            }
            if (isActive) opt.selected = true;
            selectEl.appendChild(opt);
        }
    });

    if (badgeEl) badgeEl.innerText = `Bò #${editor.selectedCowIdx + 1}`;
    if (labelEl) labelEl.innerText = `Bò #${editor.selectedCowIdx + 1}`;
    if (editor.mode === 'detect') {
        renderDetectControls();
    }
}

function selectCowInstance(idx) {
    if (idx < 0 || idx >= editor.objects.length) return;
    editor.selectedCowIdx = idx;
    editor.selectedKptId = 0; // Reset active keypoint to 0 (Đỉnh đầu)

    zoomToCow(idx);
    renderInstanceTabs();
    if (editor.mode === 'detect') {
        renderDetectControls();
    } else {
        renderKeypointList();
    }
    drawEditor();
}

// =============================================================================
// DETECT MODE & ROTATED BOUNDING BOX (OBB) MATH & CONTROLS
// =============================================================================
function renderDetectControls() {
    const cow = getActiveEditorCow();
    if (!cow || !cow.box) return;

    const angle = cow.angle || 0.0;
    const w = Math.round(Math.max(1, cow.box[2] - cow.box[0]));
    const h = Math.round(Math.max(1, cow.box[3] - cow.box[1]));

    const slider = document.getElementById('detectAngleSlider');
    const input = document.getElementById('detectAngleInput');
    const badge = document.getElementById('editorBoxAngleBadge');
    const dimBadge = document.getElementById('detectBoxDimBadge');

    if (slider) slider.value = Math.round(angle);
    if (input) input.value = Math.round(angle * 10) / 10;
    if (badge) badge.innerText = `${angle > 0 ? '+' : ''}${Math.round(angle * 10) / 10}°`;
    if (dimBadge) dimBadge.innerText = `${w}×${h}`;
}

function onDetectAngleSliderChange(val) {
    setCowAngle(parseFloat(val) || 0);
}

function onDetectAngleInputChange(val) {
    setCowAngle(parseFloat(val) || 0);
}

function setCowAngle(angleDeg) {
    const cow = getActiveEditorCow();
    if (!cow) return;

    let a = angleDeg;
    while (a > 180) a -= 360;
    while (a < -180) a += 360;
    cow.angle = Math.round(a * 10) / 10;

    renderDetectControls();
    renderInstanceTabs();
    drawEditor();

    if (editor.autoSave) {
        scheduleDetectAutoSave();
    }
}

function rotateActiveCowBox(deltaAngle) {
    const cow = getActiveEditorCow();
    if (!cow) return;
    setCowAngle((cow.angle || 0) + deltaAngle);
}

function resetActiveCowAngle() {
    setCowAngle(0);
}

function toggleAutoSave(enabled) {
    editor.autoSave = Boolean(enabled);
    localStorage.setItem('cow_editor_autosave', editor.autoSave ? '1' : '0');
    const chk = document.getElementById('chkAutoSave');
    if (chk) chk.checked = editor.autoSave;
    const statusText = document.getElementById('editorStatusText');
    if (statusText) statusText.innerText = editor.autoSave ? '⚡ Tự động lưu: ĐÃ BẬT' : '⚡ Tự động lưu: ĐÃ TẮT';
}

function scheduleDetectAutoSave() {
    if (!editor.autoSave) return;
    if (editor.autoSaveTimer) clearTimeout(editor.autoSaveTimer);

    const statusText = document.getElementById('editorStatusText');
    if (statusText) statusText.innerText = '⏳ Đang tự động lưu...';

    editor.autoSaveTimer = setTimeout(() => {
        if (editor.mode === 'detect') {
            saveDetectFrame(false, true);
        } else {
            saveImprovedFrame(false, true);
        }
    }, 1200);
}

function imagePointToBoxLocal(x, y, cow) {
    const cx = (cow.box[0] + cow.box[2]) / 2;
    const cy = (cow.box[1] + cow.box[3]) / 2;
    const angleRad = (cow.angle || 0) * Math.PI / 180;
    const dx = x - cx;
    const dy = y - cy;
    const cosA = Math.cos(-angleRad);
    const sinA = Math.sin(-angleRad);
    return {
        lx: dx * cosA - dy * sinA,
        ly: dx * sinA + dy * cosA,
        cx, cy,
        w: Math.max(1, cow.box[2] - cow.box[0]),
        h: Math.max(1, cow.box[3] - cow.box[1])
    };
}

function isPointInsideCowBox(x, y, cow) {
    if (!cow || !cow.box) return false;
    const { lx, ly, w, h } = imagePointToBoxLocal(x, y, cow);
    return Math.abs(lx) <= w / 2 + 6 && Math.abs(ly) <= h / 2 + 6;
}

function findBoxAtCoords(x, y) {
    for (let i = editor.objects.length - 1; i >= 0; i--) {
        if (isPointInsideCowBox(x, y, editor.objects[i])) {
            return i;
        }
    }
    return -1;
}

function getCornerHandleAtCoords(x, y, cow) {
    if (!cow || !cow.box) return null;
    const { lx, ly, w, h } = imagePointToBoxLocal(x, y, cow);
    const handleSize = Math.max(10, 14 / editor.zoom);
    const hw = w / 2;
    const hh = h / 2;

    // 8 handles in local coordinates:
    if (Math.abs(lx - (-hw)) <= handleSize && Math.abs(ly - (-hh)) <= handleSize) return 'tl';
    if (Math.abs(lx - 0) <= handleSize && Math.abs(ly - (-hh)) <= handleSize) return 't';
    if (Math.abs(lx - hw) <= handleSize && Math.abs(ly - (-hh)) <= handleSize) return 'tr';
    if (Math.abs(lx - hw) <= handleSize && Math.abs(ly - 0) <= handleSize) return 'r';
    if (Math.abs(lx - hw) <= handleSize && Math.abs(ly - hh) <= handleSize) return 'br';
    if (Math.abs(lx - 0) <= handleSize && Math.abs(ly - hh) <= handleSize) return 'b';
    if (Math.abs(lx - (-hw)) <= handleSize && Math.abs(ly - hh) <= handleSize) return 'bl';
    if (Math.abs(lx - (-hw)) <= handleSize && Math.abs(ly - 0) <= handleSize) return 'l';
    return null;
}

function getBoxResizeCursor(handle, angle = 0) {
    const handleAngles = {
        'tl': 45,
        't': 90,
        'tr': 135,
        'r': 0,
        'br': 45,
        'b': 90,
        'bl': 135,
        'l': 0
    };
    const baseAngle = handleAngles[handle] !== undefined ? handleAngles[handle] : 0;
    let totalAngle = ((baseAngle + angle) % 180 + 180) % 180;
    if (totalAngle >= 22.5 && totalAngle < 67.5) return 'nwse-resize';
    if (totalAngle >= 67.5 && totalAngle < 112.5) return 'ns-resize';
    if (totalAngle >= 112.5 && totalAngle < 157.5) return 'nesw-resize';
    return 'ew-resize';
}

function resizeActiveCowBox(x, y, handle) {
    const cow = getActiveEditorCow();
    if (!cow || !cow.box || !handle) return;

    const initBox = editor.resizeInitialBox || cow.box;
    const initCx = (initBox[0] + initBox[2]) / 2;
    const initCy = (initBox[1] + initBox[3]) / 2;
    const initW = Math.max(10, initBox[2] - initBox[0]);
    const initH = Math.max(10, initBox[3] - initBox[1]);
    const angle = editor.resizeInitialAngle !== undefined ? editor.resizeInitialAngle : (cow.angle || 0);

    const angleRad = (angle * Math.PI) / 180;
    const dx = x - initCx;
    const dy = y - initCy;
    const cosA = Math.cos(-angleRad);
    const sinA = Math.sin(-angleRad);

    const localX = dx * cosA - dy * sinA;
    const localY = dx * sinA + dy * cosA;

    let x1 = -initW / 2;
    let x2 = initW / 2;
    let y1 = -initH / 2;
    let y2 = initH / 2;

    const minW = 20;
    const minH = 20;

    if (handle === 'tl') {
        x1 = Math.min(localX, x2 - minW);
        y1 = Math.min(localY, y2 - minH);
    } else if (handle === 't') { // Kéo trên: dưới cố định
        y1 = Math.min(localY, y2 - minH);
    } else if (handle === 'tr') {
        x2 = Math.max(localX, x1 + minW);
        y1 = Math.min(localY, y2 - minH);
    } else if (handle === 'r') { // Kéo phải: trái cố định
        x2 = Math.max(localX, x1 + minW);
    } else if (handle === 'br') {
        x2 = Math.max(localX, x1 + minW);
        y2 = Math.max(localY, y1 + minH);
    } else if (handle === 'b') { // Kéo dưới: trên cố định
        y2 = Math.max(localY, y1 + minH);
    } else if (handle === 'bl') {
        x1 = Math.min(localX, x2 - minW);
        y2 = Math.max(localY, y1 + minH);
    } else if (handle === 'l') { // Kéo trái: phải cố định
        x1 = Math.min(localX, x2 - minW);
    }

    const newW = x2 - x1;
    const newH = y2 - y1;
    const localMidX = (x1 + x2) / 2;
    const localMidY = (y1 + y2) / 2;

    const newCx = initCx + localMidX * Math.cos(angleRad) - localMidY * Math.sin(angleRad);
    const newCy = initCy + localMidX * Math.sin(angleRad) + localMidY * Math.cos(angleRad);

    cow.box = [newCx - newW / 2, newCy - newH / 2, newCx + newW / 2, newCy + newH / 2];
    renderDetectControls();
}

function zoomToCow(idx) {
    if (!editor.canvas || !editor.objects[idx]) return;
    const cow = editor.objects[idx];

    let bx1, by1, bx2, by2;
    if (cow.box && cow.box.length === 4) {
        [bx1, by1, bx2, by2] = cow.box;
    } else {
        const placed = (cow.keypoints || []).filter(k => k.v > 0);
        if (placed.length > 0) {
            bx1 = Math.min(...placed.map(k => k.x));
            by1 = Math.min(...placed.map(k => k.y));
            bx2 = Math.max(...placed.map(k => k.x));
            by2 = Math.max(...placed.map(k => k.y));
        } else {
            bx1 = editor.imgWidth * 0.25;
            by1 = editor.imgHeight * 0.25;
            bx2 = editor.imgWidth * 0.75;
            by2 = editor.imgHeight * 0.75;
        }
    }

    const bw = Math.max(bx2 - bx1, 60);
    const bh = Math.max(by2 - by1, 60);
    const cx = (bx1 + bx2) / 2;
    const cy = (by1 + by2) / 2;

    const wrapper = document.getElementById('editorCanvasWrapper');
    const cw = wrapper ? wrapper.clientWidth || 900 : 900;
    const ch = wrapper ? wrapper.clientHeight || 600 : 600;

    editor.canvas.width = cw;
    editor.canvas.height = ch;

    const cropW = bw * 1.5;
    const cropH = bh * 1.5;
    const targetScale = Math.min(cw / cropW, ch / cropH);
    editor.zoom = Math.max(0.3, Math.min(targetScale, 4.0));

    editor.panX = cw / 2 - cx * editor.zoom;
    editor.panY = ch / 2 - cy * editor.zoom;

    const zoomLabel = document.getElementById('editorZoomLabel');
    if (zoomLabel) zoomLabel.innerText = `${Math.round(editor.zoom * 100)}%`;
}

function onSelectCow(val) {
    selectCowInstance(parseInt(val, 10) || 0);
}

function editorPrevCow() {
    if (editor.objects.length === 0) return;
    const nextIdx = (editor.selectedCowIdx - 1 + editor.objects.length) % editor.objects.length;
    selectCowInstance(nextIdx);
}

function editorNextCow() {
    if (editor.objects.length === 0) return;
    const nextIdx = (editor.selectedCowIdx + 1) % editor.objects.length;
    selectCowInstance(nextIdx);
}

function swapCurrentCowLeftRight() {
    const cow = getActiveEditorCow();
    if (!cow || !cow.keypoints) return;

    // Swap pairs: RF (3,4,5) <-> LF (6,7,8), RH (10,11,12) <-> LH (13,14,15)
    const swapPairs = [[3, 6], [4, 7], [5, 8], [10, 13], [11, 14], [12, 15]];
    const kMap = {};
    cow.keypoints.forEach(k => kMap[k.id] = { ...k });

    swapPairs.forEach(([p1, p2]) => {
        if (kMap[p1] && kMap[p2]) {
            const k1 = cow.keypoints.find(k => k.id === p1);
            const k2 = cow.keypoints.find(k => k.id === p2);
            if (k1 && k2) {
                const tempX = k1.x, tempY = k1.y, tempV = k1.v;
                k1.x = k2.x; k1.y = k2.y; k1.v = k2.v;
                k2.x = tempX; k2.y = tempY; k2.v = tempV;
            }
        }
    });

    renderKeypointList();
    drawEditor();
    const notice = document.getElementById('editorStatusText');
    if (notice) notice.innerText = `🔄 Đã đảo vị trí các khớp Trái ↔ Phải cho Bò #${editor.selectedCowIdx + 1}`;
}

function addNewCowBox() {
    const w = editor.imgWidth;
    const h = editor.imgHeight;
    const newId = editor.objects.length + 1;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const bw = w * 0.35;
    const bh = h * 0.35;

    const newKpts = [];
    for (let i = 0; i < 16; i++) {
        newKpts.push({
            id: i,
            name: `kpt_${i}`,
            x: cx + (Math.random() - 0.5) * bw * 0.5,
            y: cy + (Math.random() - 0.5) * bh * 0.5,
            v: 2
        });
    }

    editor.objects.push({
        id: newId,
        box: [cx - bw/2, cy - bh/2, cx + bw/2, cy + bh/2],
        keypoints: newKpts
    });

    editor.selectedCowIdx = editor.objects.length - 1;
    selectCowInstance(editor.selectedCowIdx);
}

function deleteCurrentCow() {
    if (editor.objects.length <= 1) {
        alert('Cần giữ lại ít nhất 1 con bò trong khung hình!');
        return;
    }
    editor.objects.splice(editor.selectedCowIdx, 1);
    editor.selectedCowIdx = Math.max(0, editor.selectedCowIdx - 1);
    selectCowInstance(editor.selectedCowIdx);
}

function selectKeypoint(idx) {
    editor.selectedKptId = idx;
    updateActiveKptBox();
    renderKeypointList();
    drawEditor();
}

function cycleKeypoint(dir = 1) {
    const curSeq = LOGICAL_KEYPOINT_CYCLE_ORDER.indexOf(editor.selectedKptId);
    let nextSeq = (curSeq + dir + LOGICAL_KEYPOINT_CYCLE_ORDER.length) % LOGICAL_KEYPOINT_CYCLE_ORDER.length;
    selectKeypoint(LOGICAL_KEYPOINT_CYCLE_ORDER[nextSeq]);
}

function toggleActiveKptVisibility() {
    const cow = getActiveEditorCow();
    if (!cow || !cow.keypoints) return;
    const kpt = cow.keypoints.find(k => k.id === editor.selectedKptId);
    if (kpt) {
        const nextV = kpt.v === 2 ? 1 : (kpt.v === 1 ? 0 : 2);
        setActiveKptVisibility(nextV);
    }
}

// Render 16 Keypoint Grid (2 Columns like Web Annotator)
function renderKeypointList() {
    const listEl = document.getElementById('keypointsScrollList');
    if (!listEl) return;
    listEl.innerHTML = '';

    const cow = getActiveEditorCow();
    if (!cow || !cow.keypoints) return;

    let placedCount = 0;
    const kMap = {};
    cow.keypoints.forEach(k => {
        kMap[k.id] = k;
        if (k.v > 0) placedCount++;
    });

    LOGICAL_KEYPOINT_CYCLE_ORDER.forEach((idx, orderSeq) => {
        const kpt = kMap[idx] || { id: idx, x: 0, y: 0, v: 0 };
        const isSelected = idx === editor.selectedKptId;

        const item = document.createElement('div');
        item.className = `editor-kpt-item ${isSelected ? 'selected' : ''}`;
        item.onclick = () => selectKeypoint(idx);

        const visText = kpt.v === 2 ? 'Vis' : (kpt.v === 1 ? 'Occ' : 'Abs');
        const visClass = `v${kpt.v}`;

        item.innerHTML = `
            <div class="editor-kpt-left">
                <span class="editor-kpt-badge" style="background-color: ${KEYPOINT_COLORS[idx]}">${idx}</span>
                <span>#${orderSeq + 1}: ${KEYPOINT_NAMES_VIETNAMESE[idx] || `Khớp ${idx}`}</span>
            </div>
            <span class="editor-kpt-vis ${visClass}">${visText}</span>
        `;
        listEl.appendChild(item);
    });

    const countEl = document.getElementById('editorKptPlacedCount');
    if (countEl) countEl.innerText = placedCount;

    updateActiveKptBox();
}

function updateActiveKptBox() {
    const nameEl = document.getElementById('activeKptName');
    if (nameEl) {
        const seq = LOGICAL_KEYPOINT_CYCLE_ORDER.indexOf(editor.selectedKptId) + 1;
        nameEl.innerText = `[#${seq}] ${editor.selectedKptId}: ${KEYPOINT_NAMES_VIETNAMESE[editor.selectedKptId] || `Khớp ${editor.selectedKptId}`}`;
    }

    const cow = getActiveEditorCow();
    if (!cow || !cow.keypoints) return;
    const kpt = cow.keypoints.find(k => k.id === editor.selectedKptId);
    const v = kpt ? kpt.v : 2;

    [0, 1, 2].forEach(val => {
        const btn = document.getElementById(`btnVis${val}`);
        if (btn) {
            if (val === v) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    });
}

function setActiveKptVisibility(v) {
    const cow = getActiveEditorCow();
    if (!cow || !cow.keypoints) return;
    const kpt = cow.keypoints.find(k => k.id === editor.selectedKptId);
    if (kpt) {
        kpt.v = v;
        updateActiveKptBox();
        renderKeypointList();
        renderInstanceTabs();
        drawEditor();
    }
}

// Canvas Event Handlers
function initCanvasEvents() {
    const canvas = editor.canvas;
    if (!canvas) return;

    canvas.onmousedown = (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const imgPos = canvasToImageCoords(mouseX, mouseY);

        // DETECT MODE HANDLING
        if (editor.mode === 'detect') {
            if (e.button === 0) {
                // Check 1: Corner resize handle on active cow
                const activeCow = getActiveEditorCow();
                const handle = getCornerHandleAtCoords(imgPos.x, imgPos.y, activeCow);
                if (handle) {
                    editor.isResizingBox = true;
                    editor.resizeHandle = handle;
                    editor.resizeInitialBox = [...activeCow.box];
                    editor.resizeInitialAngle = activeCow.angle || 0;
                    return;
                }

                // Check 2: Hit inside any cow box
                const hitIdx = findBoxAtCoords(imgPos.x, imgPos.y);
                if (hitIdx >= 0) {
                    editor.selectedCowIdx = hitIdx;
                    editor.isDraggingBox = true;
                    editor.boxDragStart = { x: imgPos.x, y: imgPos.y };
                    renderInstanceTabs();
                    renderDetectControls();
                    drawEditor();
                    return;
                }

                // Check 3: Click on empty space -> Start drawing screenshot-style box!
                editor.isDrawingNewBox = true;
                editor.drawStartPos = { x: imgPos.x, y: imgPos.y };
                editor.drawCurrentPos = { x: imgPos.x, y: imgPos.y };
                drawEditor();
            } else if (e.button === 2) {
                e.preventDefault();
                const hitIdx = findBoxAtCoords(imgPos.x, imgPos.y);
                if (hitIdx >= 0) {
                    editor.selectedCowIdx = hitIdx;
                    renderInstanceTabs();
                    renderDetectControls();
                    drawEditor();
                }
            }
            return;
        }

        // POSE MODE HANDLING (ORIGINAL)
        if (e.button === 2) {
            // Right Click: Toggle visibility of nearest keypoint
            e.preventDefault();
            const hit = findNearestKeypoint(imgPos.x, imgPos.y, 25 / editor.zoom);
            if (hit) {
                hit.kpt.v = hit.kpt.v === 2 ? 1 : (hit.kpt.v === 1 ? 0 : 2);
                editor.selectedCowIdx = hit.cowIdx;
                editor.selectedKptId = hit.kpt.id;
                renderInstanceTabs();
                renderKeypointList();
                drawEditor();
            }
            return;
        }

        if (e.button === 0) {
            // Left Click: Hit test keypoints
            const hit = findNearestKeypoint(imgPos.x, imgPos.y, 20 / editor.zoom);
            if (hit) {
                editor.selectedCowIdx = hit.cowIdx;
                editor.selectedKptId = hit.kpt.id;
                editor.isDraggingKpt = true;
                editor.draggedKpt = hit.kpt;
                renderInstanceTabs();
                renderKeypointList();
                drawEditor();
            } else {
                // Background click -> Pan canvas
                editor.isPanning = true;
                editor.lastMouseX = e.clientX;
                editor.lastMouseY = e.clientY;
            }
        }
    };

    window.onmousemove = (e) => {
        if (!editor.isOpen || !editor.canvas) return;
        const rect = editor.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const imgPos = canvasToImageCoords(mouseX, mouseY);

        // DETECT MODE HANDLING
        if (editor.mode === 'detect') {
            if (editor.isDrawingNewBox) {
                editor.drawCurrentPos = {
                    x: Math.max(0, Math.min(editor.imgWidth, imgPos.x)),
                    y: Math.max(0, Math.min(editor.imgHeight, imgPos.y))
                };
                drawEditor();
            } else if (editor.isDraggingBox) {
                const cow = getActiveEditorCow();
                if (cow && cow.box) {
                    const dx = imgPos.x - editor.boxDragStart.x;
                    const dy = imgPos.y - editor.boxDragStart.y;
                    cow.box[0] += dx;
                    cow.box[1] += dy;
                    cow.box[2] += dx;
                    cow.box[3] += dy;
                    editor.boxDragStart = { x: imgPos.x, y: imgPos.y };
                    if (cow.keypoints) {
                        cow.keypoints.forEach(k => { k.x += dx; k.y += dy; });
                    }
                    drawEditor();
                }
            } else if (editor.isResizingBox) {
                resizeActiveCowBox(imgPos.x, imgPos.y, editor.resizeHandle);
                const activeCow = getActiveEditorCow();
                editor.canvas.style.cursor = getBoxResizeCursor(editor.resizeHandle, (activeCow ? activeCow.angle : 0) || 0);
                drawEditor();
            } else {
                // Hover cursor effects
                const activeCow = getActiveEditorCow();
                const handle = getCornerHandleAtCoords(imgPos.x, imgPos.y, activeCow);
                if (handle) {
                    editor.canvas.style.cursor = getBoxResizeCursor(handle, (activeCow ? activeCow.angle : 0) || 0);
                } else if (isPointInsideCowBox(imgPos.x, imgPos.y, activeCow)) {
                    editor.canvas.style.cursor = 'move';
                } else {
                    editor.canvas.style.cursor = 'crosshair';
                }
            }
            return;
        }

        // POSE MODE HANDLING (ORIGINAL)
        editor.canvas.style.cursor = 'default';
        if (editor.isDraggingKpt && editor.draggedKpt) {
            editor.draggedKpt.x = Math.max(0, Math.min(editor.imgWidth, imgPos.x));
            editor.draggedKpt.y = Math.max(0, Math.min(editor.imgHeight, imgPos.y));
            if (editor.draggedKpt.v === 0) editor.draggedKpt.v = 2; // Auto-activate if dragged

            // Auto update bounding box bounds
            const cow = getActiveEditorCow();
            if (cow && cow.box) {
                cow.box[0] = Math.min(cow.box[0], editor.draggedKpt.x - 10);
                cow.box[1] = Math.min(cow.box[1], editor.draggedKpt.y - 10);
                cow.box[2] = Math.max(cow.box[2], editor.draggedKpt.x + 10);
                cow.box[3] = Math.max(cow.box[3], editor.draggedKpt.y + 10);
            }

            drawEditor();
        } else if (editor.isPanning) {
            const dx = e.clientX - editor.lastMouseX;
            const dy = e.clientY - editor.lastMouseY;
            editor.panX += dx;
            editor.panY += dy;
            editor.lastMouseX = e.clientX;
            editor.lastMouseY = e.clientY;
            drawEditor();
        }
    };

    window.onmouseup = () => {
        if (editor.mode === 'detect') {
            if (editor.isDrawingNewBox) {
                editor.isDrawingNewBox = false;
                const sw = Math.abs(editor.drawCurrentPos.x - editor.drawStartPos.x);
                const sh = Math.abs(editor.drawCurrentPos.y - editor.drawStartPos.y);
                if (sw >= 15 && sh >= 15) {
                    const x1 = Math.round(Math.min(editor.drawStartPos.x, editor.drawCurrentPos.x));
                    const y1 = Math.round(Math.min(editor.drawStartPos.y, editor.drawCurrentPos.y));
                    const x2 = Math.round(Math.max(editor.drawStartPos.x, editor.drawCurrentPos.x));
                    const y2 = Math.round(Math.max(editor.drawStartPos.y, editor.drawCurrentPos.y));

                    const newId = editor.objects.length + 1;
                    const newCow = {
                        id: newId,
                        box: [x1, y1, x2, y2],
                        angle: 0.0,
                        keypoints: Array.from({ length: 16 }, (_, i) => ({
                            id: i,
                            name: `kpt_${i}`,
                            x: Math.round((x1 + x2) / 2),
                            y: Math.round((y1 + y2) / 2),
                            v: 0
                        }))
                    };
                    editor.objects.push(newCow);
                    editor.selectedCowIdx = editor.objects.length - 1;

                    renderInstanceTabs();
                    renderDetectControls();
                    drawEditor();

                    const notice = document.getElementById('editorStatusText');
                    if (notice) notice.innerText = `✨ Đã vẽ khung Bò #${newId} [${x2 - x1}×${y2 - y1}] px`;

                    if (editor.autoSave) {
                        scheduleDetectAutoSave();
                    }
                } else {
                    drawEditor();
                }
            } else if (editor.isDraggingBox || editor.isResizingBox) {
                editor.isDraggingBox = false;
                editor.isResizingBox = false;
                editor.resizeHandle = null;
                editor.resizeInitialBox = null;
                editor.resizeInitialAngle = null;
                renderInstanceTabs();
                renderDetectControls();
                drawEditor();
                if (editor.autoSave) {
                    scheduleDetectAutoSave();
                }
            }
            return;
        }

        if (editor.isDraggingKpt) {
            editor.isDraggingKpt = false;
            editor.draggedKpt = null;
            renderKeypointList();
            renderInstanceTabs();
        }
        editor.isPanning = false;
    };

    canvas.oncontextmenu = (e) => e.preventDefault();

    canvas.onwheel = (e) => {
        e.preventDefault();
        if (editor.mode === 'detect') {
            if (e.ctrlKey) {
                // Ctrl + Wheel: Zoom canvas
                const delta = e.deltaY < 0 ? 1.15 : 0.85;
                zoomCanvas(delta, e.clientX, e.clientY);
            } else {
                // Wheel rotates the box left / right!
                let deltaAngle = 0;
                if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                    deltaAngle = e.deltaX > 0 ? 2.5 : -2.5;
                } else {
                    deltaAngle = e.deltaY < 0 ? 2.5 : -2.5;
                }
                rotateActiveCowBox(deltaAngle);
            }
        } else {
            // Pose mode: standard zoom
            const delta = e.deltaY < 0 ? 1.15 : 0.85;
            zoomCanvas(delta, e.clientX, e.clientY);
        }
    };
}

function findNearestKeypoint(x, y, radiusThreshold) {
    let best = null;
    let minDist = radiusThreshold;

    editor.objects.forEach((cow, cowIdx) => {
        if (!cow.keypoints) return;
        cow.keypoints.forEach(kpt => {
            const d = Math.hypot(kpt.x - x, kpt.y - y);
            if (d < minDist) {
                minDist = d;
                best = { cowIdx, kpt, dist: d };
            }
        });
    });

    return best;
}

function canvasToImageCoords(cx, cy) {
    return {
        x: (cx - editor.panX) / editor.zoom,
        y: (cy - editor.panY) / editor.zoom
    };
}

function zoomCanvas(factor, clientX = null, clientY = null) {
    const oldZoom = editor.zoom;
    editor.zoom = Math.max(0.2, Math.min(6.0, editor.zoom * factor));

    if (clientX !== null && clientY !== null && editor.canvas) {
        const rect = editor.canvas.getBoundingClientRect();
        const mouseX = clientX - rect.left;
        const mouseY = clientY - rect.top;
        editor.panX = mouseX - (mouseX - editor.panX) * (editor.zoom / oldZoom);
        editor.panY = mouseY - (mouseY - editor.panY) * (editor.zoom / oldZoom);
    }

    const zoomLabel = document.getElementById('editorZoomLabel');
    if (zoomLabel) zoomLabel.innerText = `${Math.round(editor.zoom * 100)}%`;
    drawEditor();
}

function resetCanvasZoom() {
    const wrapper = document.getElementById('editorCanvasWrapper');
    if (!wrapper || !editor.canvas) return;

    const wW = wrapper.clientWidth || 900;
    const wH = wrapper.clientHeight || 600;

    editor.canvas.width = wW;
    editor.canvas.height = wH;

    const scaleX = wW / editor.imgWidth;
    const scaleY = wH / editor.imgHeight;
    editor.zoom = Math.min(scaleX, scaleY) * 0.95;

    editor.panX = (wW - editor.imgWidth * editor.zoom) / 2;
    editor.panY = (wH - editor.imgHeight * editor.zoom) / 2;

    const zoomLabel = document.getElementById('editorZoomLabel');
    if (zoomLabel) zoomLabel.innerText = `${Math.round(editor.zoom * 100)}%`;
    drawEditor();
}

function renderEditorCanvas() {
    drawEditor();
}

// Main Render Loop for Keypoint & Detect Editor
function drawEditor() {
    const ctx = editor.ctx;
    const canvas = editor.canvas;
    if (!ctx || !canvas) return;

    const showSkeleton = document.getElementById('editorChkSkeleton') ? document.getElementById('editorChkSkeleton').checked : true;
    const showLabels = document.getElementById('editorChkLabels') ? document.getElementById('editorChkLabels').checked : true;
    const showBbox = document.getElementById('editorChkBbox') ? document.getElementById('editorChkBbox').checked : true;

    // Clear background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(editor.panX, editor.panY);
    ctx.scale(editor.zoom, editor.zoom);

    // 1. Draw Raw Pristine Frame Image
    if (editor.image && editor.image.complete) {
        ctx.drawImage(editor.image, 0, 0, editor.imgWidth, editor.imgHeight);
    }

    // 2. DRAW OBJECTS BASED ON CURRENT MODE
    if (editor.mode === 'detect') {
        // DETECT MODE: RENDER ROTATED BOUNDING BOXES (OBB)
        editor.objects.forEach((cow, cowIdx) => {
            const isSelectedCow = cowIdx === editor.selectedCowIdx;
            const alpha = isSelectedCow ? 1.0 : 0.45;
            ctx.globalAlpha = alpha;

            if (cow.box && cow.box.length === 4) {
                const [bx1, by1, bx2, by2] = cow.box;
                const cx = (bx1 + bx2) / 2;
                const cy = (by1 + by2) / 2;
                const bw = Math.max(1, bx2 - bx1);
                const bh = Math.max(1, by2 - by1);
                const angle = cow.angle || 0.0;
                const rad = angle * Math.PI / 180;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(rad);

                const hw = bw / 2;
                const hh = bh / 2;

                // Box Fill
                ctx.fillStyle = isSelectedCow ? 'rgba(52, 211, 153, 0.16)' : 'rgba(14, 165, 233, 0.08)';
                ctx.fillRect(-hw, -hh, bw, bh);

                // Box Outline
                ctx.strokeStyle = isSelectedCow ? '#34d399' : '#38bdf8';
                ctx.lineWidth = (isSelectedCow ? 2.8 : 1.6) / editor.zoom;
                if (!isSelectedCow) {
                    ctx.setLineDash([5 / editor.zoom, 3 / editor.zoom]);
                } else {
                    ctx.setLineDash([]);
                }
                ctx.strokeRect(-hw, -hh, bw, bh);
                ctx.setLineDash([]);

                // Direction Vector & Pointer (Head / Front at top -hh)
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -hh);
                ctx.strokeStyle = isSelectedCow ? '#10b981' : '#0284c7';
                ctx.lineWidth = 2.0 / editor.zoom;
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(0, -hh - 8 / editor.zoom, 5 / editor.zoom, 0, Math.PI * 2);
                ctx.fillStyle = isSelectedCow ? '#10b981' : '#0284c7';
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.2 / editor.zoom;
                ctx.stroke();

                // Center Pivot Anchor
                const ps = 5 / editor.zoom;
                ctx.beginPath();
                ctx.moveTo(-ps, 0); ctx.lineTo(ps, 0);
                ctx.moveTo(0, -ps); ctx.lineTo(0, ps);
                ctx.strokeStyle = isSelectedCow ? '#34d399' : '#38bdf8';
                ctx.lineWidth = 1.8 / editor.zoom;
                ctx.stroke();

                // Corner Handles if Selected
                if (isSelectedCow) {
                    const hs = 8 / editor.zoom;
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#059669';
                    ctx.lineWidth = 1.5 / editor.zoom;
                    const handles = [
                        [-hw, -hh], // 0: tl
                        [0, -hh],   // 1: t (cạnh trên)
                        [hw, -hh],  // 2: tr
                        [hw, 0],    // 3: r (cạnh phải)
                        [hw, hh],   // 4: br
                        [0, hh],    // 5: b (cạnh dưới)
                        [-hw, hh],  // 6: bl
                        [-hw, 0]    // 7: l (cạnh trái)
                    ];
                    handles.forEach(([hx, hy], idx) => {
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
                        ctx.strokeStyle = (idx % 2 === 1) ? '#0284c7' : '#059669';
                        ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
                    });
                }

                // Tag Label & Angle
                if (showLabels) {
                    ctx.fillStyle = isSelectedCow ? '#34d399' : '#38bdf8';
                    ctx.font = `bold ${Math.max(10, 12 / editor.zoom)}px Inter, sans-serif`;
                    ctx.shadowColor = 'rgba(0,0,0,0.85)';
                    ctx.shadowBlur = 4;
                    const sign = angle > 0 ? '+' : '';
                    ctx.fillText(`Cow #${cowIdx + 1} [${Math.round(bw)}×${Math.round(bh)} | ${sign}${Math.round(angle * 10) / 10}°]`, -hw + 4 / editor.zoom, -hh - 5 / editor.zoom);
                    ctx.shadowBlur = 0;
                }

                ctx.restore();
            }
            ctx.globalAlpha = 1.0;
        });

        // 3. Draw Screenshot Snipping Drag Box Preview
        if (editor.isDrawingNewBox) {
            const sx = Math.min(editor.drawStartPos.x, editor.drawCurrentPos.x);
            const sy = Math.min(editor.drawStartPos.y, editor.drawCurrentPos.y);
            const sw = Math.abs(editor.drawCurrentPos.x - editor.drawStartPos.x);
            const sh = Math.abs(editor.drawCurrentPos.y - editor.drawStartPos.y);

            ctx.save();
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 2.2 / editor.zoom;
            ctx.setLineDash([6 / editor.zoom, 4 / editor.zoom]);
            ctx.strokeRect(sx, sy, sw, sh);
            ctx.fillStyle = 'rgba(52, 211, 153, 0.20)';
            ctx.fillRect(sx, sy, sw, sh);

            // Snipping pill showing dimensions
            const pillW = 125 / editor.zoom;
            const pillH = 20 / editor.zoom;
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(sx, sy - pillH - 4 / editor.zoom, pillW, pillH);
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 1 / editor.zoom;
            ctx.strokeRect(sx, sy - pillH - 4 / editor.zoom, pillW, pillH);
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.max(10, 11 / editor.zoom)}px Inter, sans-serif`;
            ctx.fillText(`✂️ ${Math.round(sw)} × ${Math.round(sh)} px`, sx + 6 / editor.zoom, sy - 8 / editor.zoom);
            ctx.restore();
        }

    } else {
        // POSE MODE: RENDER SKELETON & KEYPOINTS (ORIGINAL)
        editor.objects.forEach((cow, cowIdx) => {
            const isSelectedCow = cowIdx === editor.selectedCowIdx;
            const alpha = isSelectedCow ? 1.0 : 0.35;
            ctx.globalAlpha = alpha;

            // Draw Bounding Box
            if (showBbox && cow.box && cow.box.length === 4) {
                const [bx1, by1, bx2, by2] = cow.box;
                ctx.strokeStyle = isSelectedCow ? '#38bdf8' : '#94a3b8';
                ctx.lineWidth = (isSelectedCow ? 2.5 : 1.5) / editor.zoom;
                ctx.setLineDash(isSelectedCow ? [6 / editor.zoom, 4 / editor.zoom] : [3 / editor.zoom, 3 / editor.zoom]);
                ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);
                ctx.setLineDash([]);

                // Cow ID Badge
                ctx.fillStyle = isSelectedCow ? '#38bdf8' : '#94a3b8';
                ctx.font = `bold ${Math.max(10, 12 / editor.zoom)}px Inter, sans-serif`;
                ctx.fillText(`Cow #${cowIdx + 1}`, bx1 + 4 / editor.zoom, by1 - 4 > 12 ? by1 - 4 : by1 + 14 / editor.zoom);
            }

            if (!cow.keypoints) return;
            const kMap = {};
            cow.keypoints.forEach(k => kMap[k.id] = k);

            // Draw Skeleton Connections
            if (showSkeleton) {
                SKELETON_CONNECTIONS.forEach(([i1, i2]) => {
                    const p1 = kMap[i1];
                    const p2 = kMap[i2];
                    if (p1 && p2 && p1.v > 0 && p2.v > 0) {
                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.strokeStyle = KEYPOINT_COLORS[i1];
                        ctx.lineWidth = (isSelectedCow ? 3 : 1.5) / editor.zoom;
                        if (p1.v === 1 || p2.v === 1) {
                            ctx.setLineDash([5 / editor.zoom, 3 / editor.zoom]);
                        } else {
                            ctx.setLineDash([]);
                        }
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                });
            }

            // Draw Keypoint Dots
            cow.keypoints.forEach(kpt => {
                if (kpt.v === 0 && !isSelectedCow) return;

                const isSelectedKpt = isSelectedCow && kpt.id === editor.selectedKptId;
                const radius = (isSelectedCow ? 6 : 4) / editor.zoom;

                // Outer glow if selected
                if (isSelectedKpt) {
                    ctx.beginPath();
                    ctx.arc(kpt.x, kpt.y, radius * 2.2, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
                    ctx.fill();
                }

                // Dot circle
                ctx.beginPath();
                ctx.arc(kpt.x, kpt.y, radius, 0, Math.PI * 2);
                ctx.fillStyle = KEYPOINT_COLORS[kpt.id] || '#38bdf8';
                ctx.fill();
                ctx.strokeStyle = kpt.v === 2 ? '#ffffff' : (kpt.v === 1 ? '#f59e0b' : '#ef4444');
                ctx.lineWidth = (isSelectedKpt ? 2.5 : 1.5) / editor.zoom;
                ctx.stroke();

                // Label keypoint number
                if (showLabels && isSelectedCow && kpt.v > 0) {
                    ctx.fillStyle = '#ffffff';
                    ctx.font = `bold ${Math.max(9, 11 / editor.zoom)}px Inter, sans-serif`;
                    ctx.shadowColor = 'rgba(0,0,0,0.8)';
                    ctx.shadowBlur = 4;
                    ctx.fillText(`${kpt.id}`, kpt.x + radius + 4 / editor.zoom, kpt.y + 4 / editor.zoom);
                    ctx.shadowBlur = 0;
                }
            });

            ctx.globalAlpha = 1.0;
        });
    }

    ctx.restore();
}

async function saveImprovedFrame(autoLearn = false, silent = false) {
    const statusText = document.getElementById('editorStatusText');
    if (statusText) statusText.innerText = autoLearn ? '⚡ Đang lưu & Model Pose tự học...' : '💾 Đang lưu dữ liệu vào data/active/framcai_tien...';

    try {
        const payload = {
            image_base64: editor.rawBase64,
            objects: editor.objects,
            auto_learn: autoLearn
        };

        const res = await fetch('/api/save_improved_frame', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (data.status === 'success') {
            if (!silent) {
                closeKeypointEditor(true);
                const notice = document.getElementById('statusNotice');
                if (notice) {
                    notice.innerText = `🎉 ${data.message} ${autoLearn ? '(Model đã tự học 1 batch)' : ''}`;
                }
            } else {
                if (statusText) statusText.innerText = `💾 Đã tự động lưu Pose lúc ${new Date().toLocaleTimeString()} (#${data.total_improved_frames})`;
            }
            fetchImprovedStats();
        } else {
            if (!silent) alert('Lỗi lưu frame: ' + (data.message || 'Lỗi server'));
        }
    } catch (err) {
        console.error('Failed to save improved frame:', err);
        if (!silent) alert('Lỗi kết nối khi lưu: ' + err.message);
    }
}

async function saveDetectFrame(autoLearn = false, silent = false) {
    const statusText = document.getElementById('editorStatusText');
    if (statusText) statusText.innerText = autoLearn ? '⚡ Đang lưu & Model Detect tự học...' : '💾 Đang lưu dữ liệu vào data/active/detect_framcai_tien...';

    try {
        const payload = {
            image_base64: editor.rawBase64,
            objects: editor.objects.map(o => ({
                id: o.id || 1,
                box: o.box,
                angle: o.angle || 0.0,
                cls_id: 0,
                name: 'cow'
            })),
            auto_learn: autoLearn
        };

        const res = await fetch('/api/save_detect_frame', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (data.status === 'success') {
            if (!silent) {
                closeKeypointEditor(true);
                const notice = document.getElementById('statusNotice');
                if (notice) {
                    notice.innerText = `🎉 ${data.message} ${autoLearn ? '(Model Detect đã tự học 1 batch)' : ''}`;
                }
            } else {
                if (statusText) statusText.innerText = `💾 Đã tự động lưu Detect lúc ${new Date().toLocaleTimeString()} (#${data.total_detect_frames})`;
            }
            fetchDetectImprovedStats();
        } else {
            if (!silent) alert('Lỗi lưu frame detect: ' + (data.message || 'Lỗi server'));
        }
    } catch (err) {
        console.error('Failed to save detect frame:', err);
        if (!silent) alert('Lỗi kết nối khi lưu: ' + err.message);
    }
}

function saveCurrentEditorFrame(autoLearn = false) {
    if (editor.mode === 'detect') {
        saveDetectFrame(autoLearn, false);
    } else {
        saveImprovedFrame(autoLearn, false);
    }
}

async function fetchDetectImprovedStats() {
    try {
        const res = await fetch('/api/detect_improved_stats');
        const data = await res.json();

        const badge = document.getElementById('detectImprovedCountBadge');
        if (badge) badge.innerText = `${data.total_count || 0} Frames`;

        const list = document.getElementById('recentDetectImprovedList');
        if (list && data.recent_samples) {
            if (data.recent_samples.length === 0) {
                list.innerHTML = '<em>Chưa có frame detect nào được lưu.</em>';
            } else {
                list.innerHTML = data.recent_samples.slice(-4).reverse().map(s => `
                    <div style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05)">
                        📦 <strong>${s.sample_id}</strong> (${s.cows_count} hộp) - ${s.timestamp}
                    </div>
                `).join('');
            }
        }
    } catch (err) {
        console.warn('Failed to fetch detect improved stats:', err);
    }
}

async function fetchImprovedStats() {
    try {
        const res = await fetch('/api/improved_stats');
        const data = await res.json();

        const badge = document.getElementById('improvedCountBadge');
        if (badge) badge.innerText = `${data.total_count || 0} Frames`;

        const list = document.getElementById('recentImprovedList');
        if (list && data.recent_samples) {
            if (data.recent_samples.length === 0) {
                list.innerHTML = '<em>Chưa có frame cải tiến nào được lưu.</em>';
            } else {
                list.innerHTML = data.recent_samples.slice(-4).reverse().map(s => `
                    <div style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05)">
                        ✅ <strong>${s.sample_id}</strong> (${s.cows_count} bò) - ${s.timestamp}
                    </div>
                `).join('');
            }
        }
    } catch (err) {
        console.warn('Failed to fetch improved stats:', err);
    }
}

// =============================================================================
// 10. YOUTUBE-STYLE VIDEO PLAYER CONTROLLER MODULE (LIVE DRAGGING & SCRUBBING)
// =============================================================================
let player = {
    current_frame: 0,
    total_frames: 0,
    current_time_str: "00:00",
    total_time_str: "00:00",
    progress_percent: 0.0,
    is_paused: false,
    loop: true,
    playback_speed: 1.0,
    fps: 30.0
};

let isScrubbing = false;
let scrubThrottleTimeout = null;

async function fetchPlayerState() {
    if (isScrubbing) return; // Don't overwrite UI while user is dragging scrubber!

    try {
        const res = await fetch('/api/player_state');
        const data = await res.json();

        player = { ...player, ...data };

        // Update Timeline
        const progressEl = document.getElementById('timelineProgress');
        const scrubberEl = document.getElementById('timelineScrubber');
        const pct = Math.max(0, Math.min(100, player.progress_percent || 0));

        if (progressEl) progressEl.style.width = `${pct}%`;
        if (scrubberEl) scrubberEl.style.left = `${pct}%`;

        // Update Time & Frame Labels
        const curTimeEl = document.getElementById('timeCurrent');
        const totTimeEl = document.getElementById('timeTotal');
        const frameTagEl = document.getElementById('frameCurrentTag');

        if (curTimeEl) curTimeEl.innerText = player.current_time_str || "00:00";
        if (totTimeEl) totTimeEl.innerText = player.total_time_str || "00:00";
        if (frameTagEl) frameTagEl.innerText = `(Frame ${player.current_frame || 0}/${player.total_frames || 0})`;

        // Update Play/Pause Icon
        const playIcon = document.getElementById('playIcon');
        if (playIcon) playIcon.innerText = player.is_paused ? '▶️' : '⏸️';

        // Update Loop Status
        const loopText = document.getElementById('loopStatusText');
        const btnLoop = document.getElementById('btnLoop');
        if (loopText) {
            loopText.innerText = player.loop ? 'BẬT' : 'TẮT';
            loopText.style.color = player.loop ? 'var(--accent-green)' : 'var(--text-muted)';
        }
        if (btnLoop) {
            if (player.loop) btnLoop.classList.add('active');
            else btnLoop.classList.remove('active');
        }

        // Update Auto-Next Status
        const autoNextText = document.getElementById('autoNextStatusText');
        const btnAutoNext = document.getElementById('btnAutoNext');
        if (autoNextText) {
            autoNextText.innerText = player.auto_next ? 'BẬT' : 'TẮT';
            autoNextText.style.color = player.auto_next ? 'var(--cyan-400)' : 'var(--text-muted)';
        }
        if (btnAutoNext) {
            if (player.auto_next) btnAutoNext.classList.add('active');
            else btnAutoNext.classList.remove('active');
        }

        // Sync active video if changed on backend (e.g. via auto-next)
        if (player.video_name && player.video_name !== _lastActiveVideoName) {
            _lastActiveVideoName = player.video_name;
            updatePlayerHeader(player.video_name);
            highlightActiveVideo(player.video_name);
        }

        // Update Speed Select
        const speedSel = document.getElementById('speedSelect');
        if (speedSel && document.activeElement !== speedSel) {
            speedSel.value = String(player.playback_speed);
        }

    } catch (err) {
        console.warn('Player poll error:', err);
    }
}

async function playerPlay() {
    try {
        player.is_paused = false;
        const playIcon = document.getElementById('playIcon');
        if (playIcon) playIcon.innerText = '⏸️';
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = '▶️ Video đang phát';

        const res = await fetch('/api/player_play', { method: 'POST' });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
        }
        player.is_paused = data.is_paused ?? false;
        if (playIcon) playIcon.innerText = player.is_paused ? '▶️' : '⏸️';
    } catch (err) {
        console.error('Play error:', err);
    }
}

async function playerPause() {
    try {
        player.is_paused = true;
        const playIcon = document.getElementById('playIcon');
        if (playIcon) playIcon.innerText = '▶️';
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = '⏸️ Video đã tạm dừng';

        const res = await fetch('/api/player_pause', { method: 'POST' });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
        }
        player.is_paused = data.is_paused ?? true;
        if (playIcon) playIcon.innerText = player.is_paused ? '▶️' : '⏸️';
    } catch (err) {
        console.error('Pause error:', err);
    }
}

async function playerTogglePlay() {
    if (player.is_paused) {
        await playerPlay();
    } else {
        await playerPause();
    }
}

async function playerReplay() {
    try {
        player.is_paused = false;
        const playIcon = document.getElementById('playIcon');
        if (playIcon) playIcon.innerText = '⏸️';
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = '🔄 Đã phát lại video từ đầu';

        const res = await fetch('/api/player_replay', { method: 'POST' });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
        }
        player.is_paused = data.is_paused ?? false;
        if (playIcon) playIcon.innerText = player.is_paused ? '▶️' : '⏸️';
        setTimeout(fetchPlayerState, 100);
    } catch (err) {
        console.error('Replay error:', err);
    }
}

async function playerStep(delta) {
    try {
        const d = parseInt(delta) || 1;
        const res = await fetch('/api/player_step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ delta: d })
        });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
        }
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `⏭️ Đã chuyển ${d > 0 ? '+' : ''}${d} frame`;
    } catch (err) {
        console.error('Step error:', err);
    }
}

async function playerJump(deltaSeconds) {
    try {
        const dSec = parseFloat(deltaSeconds) || 5.0;
        const res = await fetch('/api/player_jump', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ delta: dSec })
        });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
        }
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `⏩ Đã ${dSec > 0 ? 'tua tới' : 'lùi'} ${Math.abs(dSec)}s`;
    } catch (err) {
        console.error('Jump error:', err);
    }
}

async function playerSetSpeed(speedVal) {
    const spd = parseFloat(speedVal) || 1.0;
    const speedSel = document.getElementById('speedSelect');
    if (speedSel) {
        speedSel.value = String(spd);
        speedSel.blur();
    }
    player.playback_speed = spd;

    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = `⏩ ĐÃ ĐỔI TỐC ĐỘ PHÁT: ${spd}x (${spd < 1.0 ? 'Chậm' : (spd > 1.0 ? 'Nhanh' : 'Chuẩn')})`;

    try {
        await fetch('/api/player_speed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ speed: spd })
        });
        setTimeout(fetchPlayerState, 150);
    } catch (err) {
        console.error('Speed error:', err);
    }
}

async function setTargetFps(fpsVal) {
    const fps = parseInt(fpsVal) || 999;
    state.target_fps = fps;
    const fpsSel = document.getElementById('fpsSelect');
    if (fpsSel) {
        fpsSel.value = String(fps);
        fpsSel.blur(); // Release focus to avoid browser lock
    }

    const fpsBadge = document.getElementById('fpsBadge');
    if (fpsBadge) {
        fpsBadge.style.transition = 'all 0.3s ease';
        fpsBadge.style.transform = 'scale(1.2)';
        fpsBadge.style.color = '#00f2fe';
        setTimeout(() => {
            if (fpsBadge) fpsBadge.style.transform = 'scale(1)';
        }, 300);
    }

    const fpsLabel = fps >= 500 ? '♾️ TỐI ĐA (Max GPU / Tua Nhanh)' : `${fps} FPS`;
    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = `🎯 Đã đổi tốc độ khung hình: ${fpsLabel}`;

    try {
        await fetch('/api/player_fps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fps: fps })
        });
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ target_fps: fps })
        });
        setTimeout(fetchState, 300);
    } catch (err) {
        console.error('FPS error:', err);
    }
}

async function playerToggleLoop() {
    const nextLoop = !player.loop;
    try {
        const res = await fetch('/api/player_loop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ loop: nextLoop })
        });
        player.loop = nextLoop;
        if (nextLoop) player.auto_next = false;
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `🔁 Lặp lại video: ${nextLoop ? 'BẬT' : 'TẮT'}`;
    } catch (err) {
        console.error('Loop error:', err);
    }
}

async function playerNextVideo() {
    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = '⏭️ Chuyển video tiếp theo...';
    try {
        const res = await fetch('/api/player_next', { method: 'POST' });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
            _lastActiveVideoName = player.video_name;
            updatePlayerHeader(player.video_name);
            highlightActiveVideo(player.video_name);
            if (notice) notice.innerText = `🎬 Đang phát: ${player.video_name}`;
        }
    } catch (err) {
        console.warn('Next video error:', err);
        if (notice) notice.innerText = `❌ Lỗi: ${err.message}`;
    }
}

async function playerPrevVideo() {
    const notice = document.getElementById('statusNotice');
    if (notice) notice.innerText = '⏮️ Chuyển video trước...';
    try {
        const res = await fetch('/api/player_prev', { method: 'POST' });
        const data = await res.json();
        if (data && data.state) {
            player = { ...player, ...data.state };
            _lastActiveVideoName = player.video_name;
            updatePlayerHeader(player.video_name);
            highlightActiveVideo(player.video_name);
            if (notice) notice.innerText = `🎬 Đang phát: ${player.video_name}`;
        }
    } catch (err) {
        console.warn('Prev video error:', err);
        if (notice) notice.innerText = `❌ Lỗi: ${err.message}`;
    }
}

async function playerToggleAutoNext() {
    const nextVal = !player.auto_next;
    try {
        const res = await fetch('/api/player_auto_next', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ auto_next: nextVal })
        });
        const data = await res.json();
        player.auto_next = nextVal;
        if (nextVal) player.loop = false;
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `🔁 Tự động chuyển video: ${nextVal ? 'BẬT' : 'TẮT'}`;
    } catch (err) {
        console.warn('Auto-next toggle error:', err);
    }
}

// -----------------------------------------------------------------------------
// Interactive Scrubbing Engine (Mouse Drag & Touch on Timeline)
// -----------------------------------------------------------------------------
function initTimelineScrubber() {
    const container = document.getElementById('timelineContainer');
    const hoverLine = document.getElementById('timelineHoverLine');
    const tooltip = document.getElementById('timelineTooltip');
    if (!container) return;

    let seekAbortController = null;
    let wasPlayingBeforeScrub = false;

    function calculatePercentFromEvent(e) {
        const rect = container.getBoundingClientRect();
        const clientX = (e.touches && e.touches.length > 0) ? e.touches[0].clientX : e.clientX;
        const offsetX = Math.max(0, Math.min(rect.width, clientX - rect.left));
        return Math.max(0, Math.min(100, (offsetX / rect.width) * 100));
    }

    function updateScrubberUI(pct) {
        const progressEl = document.getElementById('timelineProgress');
        const scrubberEl = document.getElementById('timelineScrubber');
        if (progressEl) progressEl.style.width = `${pct}%`;
        if (scrubberEl) scrubberEl.style.left = `${pct}%`;

        // Estimate time label while dragging
        const totSec = (player.total_frames / (player.fps || 25.0)) || 0;
        const estCurSec = (pct / 100) * totSec;
        const mins = String(Math.floor(estCurSec / 60)).padStart(2, '0');
        const secs = String(Math.floor(estCurSec % 60)).padStart(2, '0');
        const estFrame = Math.round((pct / 100) * (player.total_frames || 1));

        const curTimeEl = document.getElementById('timeCurrent');
        const frameTagEl = document.getElementById('frameCurrentTag');
        if (curTimeEl) curTimeEl.innerText = `${mins}:${secs}`;
        if (frameTagEl) frameTagEl.innerText = `(Frame ${estFrame}/${player.total_frames || 0})`;
    }

    async function sendSeek(pct) {
        if (seekAbortController) {
            seekAbortController.abort();
        }
        seekAbortController = new AbortController();
        try {
            const res = await fetch('/api/player_seek', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ percent: pct }),
                signal: seekAbortController.signal
            });
            const data = await res.json();
            if (data && data.state) {
                const curPaused = player.is_paused;
                player = { ...player, ...data.state };
                if (isScrubbing) {
                    player.is_paused = curPaused;
                }
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.warn('Seek error:', err);
            }
        }
    }

    // Hover Effect & Tooltip
    container.addEventListener('mousemove', (e) => {
        if (isScrubbing) return;
        const pct = calculatePercentFromEvent(e);
        if (hoverLine) hoverLine.style.width = `${pct}%`;
        
        if (tooltip && player.total_frames > 0) {
            tooltip.style.display = 'block';
            tooltip.style.left = `${pct}%`;
            const totSec = (player.total_frames / (player.fps || 25.0)) || 0;
            const estCurSec = (pct / 100) * totSec;
            const mins = String(Math.floor(estCurSec / 60)).padStart(2, '0');
            const secs = String(Math.floor(estCurSec % 60)).padStart(2, '0');
            const estFrame = Math.round((pct / 100) * player.total_frames);
            tooltip.innerText = `${mins}:${secs} (Frame ${estFrame})`;
        }
    });

    container.addEventListener('mouseleave', () => {
        if (!isScrubbing) {
            if (hoverLine) hoverLine.style.width = '0%';
            if (tooltip) tooltip.style.display = 'none';
        }
    });

    // Start Dragging
    function onScrubStart(e) {
        e.preventDefault();
        isScrubbing = true;
        wasPlayingBeforeScrub = !player.is_paused;
        container.classList.add('dragging');
        
        const pct = calculatePercentFromEvent(e);
        updateScrubberUI(pct);
        sendSeek(pct);
    }

    container.addEventListener('mousedown', onScrubStart);
    container.addEventListener('touchstart', onScrubStart, { passive: false });

    // Drag in Progress
    function onScrubMove(e) {
        if (!isScrubbing) return;
        e.preventDefault();
        const pct = calculatePercentFromEvent(e);
        updateScrubberUI(pct);

        // Throttle backend calls during drag (every 75ms)
        if (!scrubThrottleTimeout) {
            scrubThrottleTimeout = setTimeout(() => {
                sendSeek(pct);
                scrubThrottleTimeout = null;
            }, 75);
        }
    }

    window.addEventListener('mousemove', onScrubMove);
    window.addEventListener('touchmove', onScrubMove, { passive: false });

    // End Dragging
    async function onScrubEnd(e) {
        if (!isScrubbing) return;
        isScrubbing = false;
        container.classList.remove('dragging');
        if (tooltip) tooltip.style.display = 'none';
        if (hoverLine) hoverLine.style.width = '0%';

        if (scrubThrottleTimeout) {
            clearTimeout(scrubThrottleTimeout);
            scrubThrottleTimeout = null;
        }

        const pct = calculatePercentFromEvent(e);
        await sendSeek(pct);

        // If it was playing before scrubbing, keep playing!
        if (wasPlayingBeforeScrub) {
            playerPlay();
        } else {
            setTimeout(fetchPlayerState, 100);
        }
    }

    window.addEventListener('mouseup', onScrubEnd);
    window.addEventListener('touchend', onScrubEnd);
}

// Global Keyboard Shortcuts (Like YouTube & Web Annotator)
window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
        return;
    }

    // -------------------------------------------------------------------------
    // A. Editor Keyboard Shortcuts (Active when Keypoint/Detect Editor is Open)
    // -------------------------------------------------------------------------
    if (editor && editor.isOpen) {
        if (e.ctrlKey && (e.key === 's' || e.key === 'S')) {
            e.preventDefault();
            saveCurrentEditorFrame(false);
            return;
        }

        const key = e.key.toLowerCase();
        if (e.key === 'Escape') {
            e.preventDefault();
            closeKeypointEditor(true);
            return;
        }

        // Mode toggle shortcut
        if (key === 'm') {
            e.preventDefault();
            setEditorMode(editor.mode === 'pose' ? 'detect' : 'pose');
            return;
        }

        if (editor.mode === 'detect') {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                deleteCurrentCow();
            } else if (key === 'z') {
                e.preventDefault();
                editorPrevCow();
            } else if (key === 'x') {
                e.preventDefault();
                editorNextCow();
            } else if (key === 'q' || key === 'arrowleft') {
                e.preventDefault();
                rotateActiveCowBox(-2);
            } else if (key === 'e' || key === 'arrowright') {
                e.preventDefault();
                rotateActiveCowBox(2);
            } else if (key === 'r') {
                e.preventDefault();
                resetActiveCowAngle();
            }
            return;
        }

        if (key === 'z') {
            e.preventDefault();
            editorPrevCow();
        } else if (key === 'x') {
            e.preventDefault();
            editorNextCow();
        } else if (key === 'a') {
            e.preventDefault();
            cycleKeypoint(-1);
        } else if (key === 's' && !e.ctrlKey) {
            e.preventDefault();
            cycleKeypoint(1);
        } else if (e.code === 'Space' || key === 'v') {
            e.preventDefault();
            toggleActiveKptVisibility();
        } else if (key === 'c') {
            e.preventDefault();
            deleteCurrentCow();
        } else if (key === 'd') {
            e.preventDefault();
            addNewCowBox();
        } else if (key === 'r') {
            e.preventDefault();
            resetCanvasZoom();
        } else if (e.key >= '1' && e.key <= '9') {
            const num = parseInt(e.key, 10);
            if (num >= 1 && num <= 9) selectKeypoint(num - 1);
        } else if (e.key === '0') {
            selectKeypoint(9);
        } else {
            const extraKeys = { 'q': 10, 'w': 11, 'e': 12, 't': 13, 'y': 14, 'u': 15 };
            if (extraKeys[key] !== undefined) {
                selectKeypoint(extraKeys[key]);
            }
        }
        return;
    }

    // -------------------------------------------------------------------------
    // B. Player Global Keyboard Shortcuts (Active during Live Video Playback)
    // -------------------------------------------------------------------------
    if (e.code === 'Space' || e.key === 'k') {
        e.preventDefault();
        playerTogglePlay();
    } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (e.shiftKey) playerJump(-5);
        else playerStep(-1);
    } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (e.shiftKey) playerJump(5);
        else playerStep(1);
    } else if (e.key === 'j') {
        playerJump(-5);
    } else if (e.key === 'l') {
        playerJump(5);
    } else if (e.key === 'n' || (e.shiftKey && (e.key === 'N' || e.key === 'n'))) {
        e.preventDefault();
        playerNextVideo();
    } else if (e.key === 'p' || (e.shiftKey && (e.key === 'P' || e.key === 'p'))) {
        e.preventDefault();
        playerPrevVideo();
    } else if (e.code === 'Home') {
        e.preventDefault();
        playerReplay();
    }
});

// Initialize Scrubber listeners on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTimelineScrubber);
} else {
    initTimelineScrubber();
}

// Sync player state continuously
fetchPlayerState();
setInterval(fetchPlayerState, 300);

// Sync stats on load
fetchImprovedStats();
setInterval(fetchImprovedStats, 5000);
fetchDetectImprovedStats();
setInterval(fetchDetectImprovedStats, 5000);

// Initial Sync
fetchState();
setInterval(fetchState, 1500);

let currentEngine = 'pytorch';
let ttaEnabled = false;

async function switchEngine(type) {
    state.engine_type = type;
    const statusMsg = document.getElementById('engineStatusMsg');
    
    if (statusMsg) statusMsg.innerHTML = `⏳ Đang chuyển sang động cơ ${type.toUpperCase()}...`;
    
    try {
        const resp = await fetch('/api/settings', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ engine_type: type })
        });
        const res = await resp.json();
        
        if (!resp.ok || res.status === 'error') {
            if (statusMsg) statusMsg.innerHTML = `<span style="color:var(--rose-400)">⚠️ ${res.message || 'Không thể chuyển động cơ'}</span>`;
            await fetchState();
            return;
        }

        if (type === 'pytorch') {
            if (statusMsg) statusMsg.innerHTML = '<span style="color:var(--emerald-400)">🔥 Đang chạy PyTorch CUDA gốc (GPU RTX)</span>';
        } else if (type === 'tensorrt') {
            if (statusMsg) statusMsg.innerHTML = '<span style="color:var(--cyan-400)">⚡ Đã bật TensorRT GPU FP16 siêu tốc!</span>';
        } else if (type === 'openvino') {
            if (statusMsg) statusMsg.innerHTML = '<span style="color:var(--emerald-400)">💎 Đã bật OpenVINO CPU!</span>';
        }
    } catch (e) {
        if (statusMsg) statusMsg.innerHTML = `<span style="color:var(--rose-400)">❌ Lỗi chuyển động cơ: ${e}</span>`;
    }
    fetchState();
}

async function toggleTTA() {
    state.enable_tta = !state.enable_tta;
    await fetch('/api/settings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ enable_tta: state.enable_tta })
    });
    fetchState();
}

// =============================================================================
// 8. HEALTH & BIOMECHANICS MONITORING SUBSYSTEM (PRIORITY 1)
// =============================================================================
let healthFilterMode = 'all'; // 'all', 'healthy', 'warn', 'alert'
let cachedHealthCows = [];

function filterHealthCategory(category) {
    healthFilterMode = category;
    const btnMap = {
        'all': 'btnFilterAll',
        'healthy': 'btnFilterHealthy',
        'warn': 'btnFilterWarn',
        'alert': 'btnFilterAlert'
    };
    Object.entries(btnMap).forEach(([cat, btnId]) => {
        const btn = document.getElementById(btnId);
        if (btn) {
            if (cat === category) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    });
    renderCowHealthCards(cachedHealthCows);
}

async function saveHeatEnvironment() {
    const tempInput = document.getElementById('ambientTemp');
    const humInput = document.getElementById('ambientHumidity');
    const temp = tempInput && tempInput.value !== '' ? parseFloat(tempInput.value) : null;
    const hum = humInput && humInput.value !== '' ? parseFloat(humInput.value) : null;

    try {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ambient_temperature_c: temp,
                ambient_humidity_pct: hum,
                heat_stress_enabled: (temp !== null && hum !== null)
            })
        });
        document.getElementById('statusNotice').innerText = `🌡️ Đã cập nhật môi trường: ${temp}°C, ${hum}%`;
        await renderHealthAnalytics();
    } catch (e) {
        console.error('Error saving heat environment:', e);
    }
}

async function renderHealthAnalytics() {
    try {
        const res = await fetch('/api/health_overview');
        if (!res.ok) return;
        const data = await res.json();

        // Update overall counters
        const totalEl = document.getElementById('statTotalCount');
        const healthyEl = document.getElementById('statHealthyCount');
        const warnEl = document.getElementById('statWarnCount');
        const alertEl = document.getElementById('statAlertCount');
        const activeBadge = document.getElementById('activeCowsCountBadge');

        if (totalEl) totalEl.innerText = data.total_active || 0;
        if (healthyEl) healthyEl.innerText = data.healthy_count || 0;
        if (warnEl) warnEl.innerText = data.warn_count || 0;
        if (alertEl) alertEl.innerText = data.alert_count || 0;
        if (activeBadge) activeBadge.innerText = `${data.total_active || 0} con`;

        // Update THI Badges
        const thiVal = document.getElementById('heatThiValue');
        const thiBadge = document.getElementById('heatRiskBadge');
        if (data.cows && data.cows.length > 0 && data.cows[0].heat_thi !== null) {
            const thi = data.cows[0].heat_thi;
            const lvl = data.cows[0].heat_risk_level;
            const lbl = data.cows[0].heat_risk_label;
            if (thiVal) thiVal.innerText = `THI ${thi}`;
            if (thiBadge) {
                thiBadge.innerText = lbl;
                if (lvl === 'normal') {
                    thiBadge.style.color = 'var(--emerald-400)';
                    thiBadge.style.borderColor = 'var(--emerald-400)';
                } else if (lvl === 'mild' || lvl === 'moderate') {
                    thiBadge.style.color = 'var(--amber-400)';
                    thiBadge.style.borderColor = 'var(--amber-400)';
                } else {
                    thiBadge.style.color = 'var(--rose-400)';
                    thiBadge.style.borderColor = 'var(--rose-400)';
                }
            }
        }

        cachedHealthCows = data.cows || [];
        renderCowHealthCards(cachedHealthCows);
        await renderHealthAlerts();
    } catch (err) {
        // Silent fail on network lag
    }
}

function renderCowHealthCards(cows) {
    const container = document.getElementById('cowHealthListContainer');
    if (!container) return;

    let filtered = cows || [];
    if (healthFilterMode === 'healthy') {
        filtered = filtered.filter(c => c.health_status === 'HEALTHY');
    } else if (healthFilterMode === 'warn') {
        filtered = filtered.filter(c => c.health_status.includes('WARN'));
    } else if (healthFilterMode === 'alert') {
        filtered = filtered.filter(c => c.health_status.includes('ALERT'));
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:var(--text-tertiary); font-size:0.75rem; padding:18px 0;">
                Không có cá thể bò nào trong danh mục này.
            </div>
        `;
        return;
    }

    const html = filtered.map(c => {
        const isAlert = c.health_status.includes('ALERT');
        const isWarn = c.health_status.includes('WARN');
        const borderCol = isAlert ? 'var(--rose-400)' : (isWarn ? 'var(--amber-400)' : 'rgba(255,255,255,0.08)');
        const bgCol = isAlert ? 'rgba(244, 63, 94, 0.08)' : (isWarn ? 'rgba(245, 158, 11, 0.05)' : 'rgba(0,0,0,0.3)');

        const loco = c.locomotion_score !== undefined ? c.locomotion_score : 0;
        let locoBadge = 'Điểm 0 (Xanh)';
        let locoTitle = 'Bình thường (Normal)';
        let locoColor = 'var(--emerald-400)';
        let badgeBg = 'rgba(16, 185, 129, 0.15)';

        if (loco === 3) {
            locoBadge = 'Điểm 3 (Đỏ)';
            locoTitle = 'Què rất nặng';
            locoColor = 'var(--rose-400)';
            badgeBg = 'rgba(244, 63, 94, 0.18)';
        } else if (loco === 2) {
            locoBadge = 'Điểm 2 (Cam)';
            locoTitle = 'Què rõ rệt';
            locoColor = 'var(--orange-400)';
            badgeBg = 'rgba(249, 115, 22, 0.18)';
        } else if (loco === 1) {
            locoBadge = 'Điểm 1 (Vàng)';
            locoTitle = 'Khập khiễng nhẹ';
            locoColor = 'var(--amber-400)';
            badgeBg = 'rgba(245, 158, 11, 0.18)';
        }

        const dwell = c.dwell_sec || {};
        const dwellStr = `Ăn: ${Math.round(dwell.feeding || 0)}s | Đi: ${Math.round(dwell.walking || 0)}s | Nằm: ${Math.round(dwell.lying || 0)}s`;
        const limpLegStr = c.limping_leg && c.limping_leg !== 'none' ? `<span style="color:${locoColor}; font-weight:700">🦵 ${c.limping_leg}</span>` : '';
        const trackUpStr = c.tracking_up_status || (c.is_decisive_walk ? 'Khớp bước (Tracking up)' : 'Bình thường');

        return `
            <div style="background:${bgCol}; border:1px solid ${borderCol}; border-radius:var(--r-xs); padding:8px 10px; display:flex; flex-direction:column; gap:4px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="font-weight:800; font-size:0.78rem; color:#fff; font-family:var(--font-mono)">BÒ #${c.track_id}</span>
                        <span style="font-size:0.65rem; padding:2px 6px; border-radius:3px; font-weight:700; background:${badgeBg}; border:1px solid ${locoColor}; color:${locoColor}">
                            ${locoBadge}: ${locoTitle}
                        </span>
                    </div>
                    <span style="font-size:0.72rem; font-weight:700; color:${locoColor}; font-family:var(--font-mono)">
                        ${c.health_score || 100}%
                    </span>
                </div>

                <div style="display:flex; justify-content:space-between; font-size:0.66rem; color:var(--text-secondary); margin-top:2px;">
                    <span>Dáng: <strong style="color:#fff">${c.behavior || 'Đang theo dõi'}</strong></span>
                    <span>Lưng: <strong style="color:${c.back_arch_angle < 138 ? 'var(--rose-400)' : (c.back_arch_angle < 149 ? 'var(--amber-400)' : 'var(--emerald-400)')}">${c.back_arch_angle || 175}°</strong></span>
                    <span>Đầu 0-1-2: <strong style="color:${(c.head_dev_angle || 45) >= 53 ? 'var(--amber-400)' : 'var(--emerald-400)'}">${c.head_angle_012 || 135}°</strong></span>
                    <span>Lệch tì: <strong style="color:${c.stance_asymmetry > 0.22 ? 'var(--rose-400)' : 'var(--emerald-400)'}">${Math.round((c.stance_asymmetry || 0) * 100)}%</strong></span>
                </div>

                <div style="display:flex; justify-content:space-between; font-size:0.64rem; color:var(--text-tertiary); margin-top:1px;">
                    <span>Bước: <strong style="color:${c.tracking_up ? 'var(--emerald-400)' : 'var(--amber-400)'}">${trackUpStr}</strong></span>
                    ${limpLegStr ? `<span>${limpLegStr}</span>` : `<span>Nhịp: <strong>${c.is_decisive_walk ? 'Đi dứt khoát' : 'Ổn định'}</strong></span>`}
                </div>

                <div style="font-size:0.62rem; color:var(--text-tertiary); font-family:var(--font-mono); margin-top:1px;">
                    ⏱️ ${dwellStr}
                </div>

                ${c.recommendation ? `
                    <div style="font-size:0.65rem; color:${isAlert ? 'var(--rose-300)' : (isWarn ? 'var(--amber-300)' : 'var(--emerald-300)')}; background:rgba(0,0,0,0.3); padding:4px 6px; border-radius:3px; margin-top:2px; border-left:2px solid ${locoColor}">
                        <strong>📋 Hành động:</strong> ${c.recommendation}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');

    container.innerHTML = html;
}

async function renderHealthAlerts() {
    const container = document.getElementById('healthAlertsListContainer');
    const badge = document.getElementById('pendingAlertsBadge');
    if (!container) return;

    try {
        const res = await fetch('/api/health_alerts?limit=15&status=pending');
        if (!res.ok) return;
        const data = await res.json();
        const alerts = data.alerts || [];

        if (badge) {
            badge.innerText = `${alerts.length} Cảnh báo`;
            badge.style.color = alerts.length > 0 ? 'var(--rose-400)' : 'var(--emerald-400)';
            badge.style.borderColor = alerts.length > 0 ? 'var(--rose-400)' : 'var(--emerald-400)';
        }

        if (alerts.length === 0) {
            container.innerHTML = `
                <div style="text-align:center; color:var(--text-tertiary); font-size:0.72rem; padding:12px 0;">
                    ✅ Không có cảnh báo tồn đọng. Đàn bò ổn định!
                </div>
            `;
            return;
        }

        container.innerHTML = alerts.map(a => `
            <div style="background:rgba(244, 63, 94, 0.08); border:1px solid var(--rose-400); border-radius:var(--r-xs); padding:6px 8px; display:flex; flex-direction:column; gap:3px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong style="color:var(--rose-400); font-size:0.72rem;">${a.alert_id} (Bò #${a.cow_id})</strong>
                    <span style="font-size:0.62rem; color:var(--text-tertiary); font-family:var(--font-mono)">${a.timestamp_str ? a.timestamp_str.slice(11) : ''}</span>
                </div>
                <div style="font-size:0.68rem; color:#fff; font-weight:500;">${a.message}</div>
                ${a.recommendation ? `<div style="font-size:0.63rem; color:var(--amber-300);">💡 ${a.recommendation}</div>` : ''}
                <div style="display:flex; gap:6px; margin-top:4px;">
                    <button onclick="acknowledgeAlert('${a.alert_id}', 'confirmed_true')" class="btn-ctrl" style="flex:1; padding:3px 6px; font-size:0.65rem; background:rgba(16, 185, 129, 0.18); border-color:var(--emerald-400); color:var(--emerald-400); font-weight:700;">
                        ✅ Xác nhận đúng
                    </button>
                    <button onclick="acknowledgeAlert('${a.alert_id}', 'false_alarm')" class="btn-ctrl" style="flex:1; padding:3px 6px; font-size:0.65rem; background:rgba(244, 63, 94, 0.12); border-color:var(--rose-400); color:var(--rose-400);">
                        ❌ Báo sai
                    </button>
                </div>
            </div>
        `).join('');
    } catch (e) {
        // Network lag
    }
}

async function acknowledgeAlert(alertId, status) {
    try {
        await fetch(`/api/health_alerts/${alertId}/acknowledge`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: status, user: 'Quản lý chuồng' })
        });
        const msg = status === 'confirmed_true' ? '✅ Đã xác nhận cảnh báo đúng' : '🗑️ Đã đánh dấu báo sai';
        document.getElementById('statusNotice').innerText = `${msg} (${alertId})`;
        await renderHealthAlerts();
    } catch (e) {
        console.error('Failed to acknowledge alert:', e);
    }
}

// Start periodic health & feed telemetry refresh loop (every 1.5 seconds)
let currentFeedMeasurementId = null;

async function refreshFeedStatus() {
    try {
        const res = await fetch('/api/feed/status');
        if (!res.ok) return;
        const data = await res.json();
        renderFeedTelemetry(data);
    } catch (e) {
        // Network lag
    }
}

function renderFeedTelemetry(data) {
    if (!data) return;

    currentFeedMeasurementId = data.measurement_id;

    const weightEl = document.getElementById('feedWeightVal');
    const typeLabelEl = document.getElementById('feedTypeLabel');
    const volEl = document.getElementById('feedVolumeVal');
    const heightLabelEl = document.getElementById('feedHeightLabel');
    const accessPctEl = document.getElementById('feedAccessPct');
    const accessBarEl = document.getElementById('feedAccessBar');
    const accessibleKgEl = document.getElementById('feedAccessibleKg');
    const outOfReachKgEl = document.getElementById('feedOutOfReachKg');
    const actionEl = document.getElementById('feedDecisionAction');
    const priorityEl = document.getElementById('feedDecisionPriority');
    const reasonEl = document.getElementById('feedDecisionReason');
    const approveBtn = document.getElementById('btnApproveFeedAction');
    const selectFeedEl = document.getElementById('selectFeedType');

    if (weightEl && data.weight_kg !== undefined) {
        weightEl.innerText = `${data.weight_kg.toFixed(1)} kg`;
    }
    if (typeLabelEl && data.feed_type) {
        typeLabelEl.innerText = `${data.feed_type} (${data.density_kg_m3 || 450} kg/m³)`;
    }
    if (volEl && data.volume_liters !== undefined) {
        volEl.innerText = `${data.volume_liters.toFixed(1)} L`;
    }
    if (heightLabelEl) {
        heightLabelEl.innerText = `Cao tb: ${data.mean_height_cm || 0} cm (Max: ${data.max_height_cm || 0} cm)`;
    }

    const pct = Math.round((data.accessibility_ratio || 1.0) * 100);
    if (accessPctEl) accessPctEl.innerText = `${pct}%`;
    if (accessBarEl) accessBarEl.style.width = `${pct}%`;
    if (accessibleKgEl) accessibleKgEl.innerText = `${data.accessible_kg || 0} kg`;
    if (outOfReachKgEl) outOfReachKgEl.innerText = `${data.out_of_reach_kg || 0} kg`;

    if (actionEl) {
        if (data.recommended_action === 'push_feed') {
            actionEl.innerText = '🤖 ĐẨY / VUN THỨC ĂN (AGV PUSH)';
            actionEl.style.color = 'var(--amber-400)';
        } else if (data.recommended_action === 'add_feed') {
            actionEl.innerText = '🌾 BỔ SUNG TMR (REFILL)';
            actionEl.style.color = 'var(--rose-400)';
        } else if (data.recommended_action === 'collect_leftover') {
            actionEl.innerText = '🧹 THU DỌN THỨC ĂN CŨ';
            actionEl.style.color = 'var(--amber-400)';
        } else {
            actionEl.innerText = '✅ MỨC THỨC ĂN ĐẦY ĐỦ';
            actionEl.style.color = 'var(--emerald-400)';
        }
    }

    if (priorityEl) {
        priorityEl.innerText = (data.action_priority || 'NORMAL').toUpperCase();
        priorityEl.style.color = data.action_priority === 'urgent' ? 'var(--rose-400)' : 'var(--cyan-400)';
        priorityEl.style.borderColor = data.action_priority === 'urgent' ? 'var(--rose-400)' : 'var(--cyan-400)';
    }

    if (reasonEl) {
        reasonEl.innerText = data.action_reason || 'Máng thức ăn trong trạng thái tiêu chuẩn.';
    }

    if (approveBtn) {
        if (data.recommended_action !== 'no_action' && !data.action_approved) {
            approveBtn.style.display = 'block';
            approveBtn.innerText = `🤖 DUYỆT LỆNH ROBOT: ${data.recommended_action.toUpperCase()}`;
        } else {
            approveBtn.style.display = 'none';
        }
    }
}

async function onFeedTypeChanged(feedType) {
    try {
        await fetch('/api/feed/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feed_type: feedType })
        });
        document.getElementById('statusNotice').innerText = `🌾 Đã cập nhật loại khẩu phần: ${feedType}`;
        refreshFeedStatus();
    } catch (e) {
        console.error('Failed to change feed type:', e);
    }
}

async function calibrateFeedBaseline() {
    try {
        const res = await fetch('/api/feed/calibrate_baseline', { method: 'POST' });
        const data = await res.json();
        if (data.status === 'success') {
            document.getElementById('statusNotice').innerText = '📐 Đã hiệu chuẩn mặt đáy máng rỗng thành công!';
            refreshFeedStatus();
        }
    } catch (e) {
        console.error('Failed to calibrate baseline:', e);
    }
}

async function approveCurrentFeedAction() {
    if (!currentFeedMeasurementId) return;
    try {
        const res = await fetch('/api/feed/decision/approve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ measurement_id: currentFeedMeasurementId, user: 'Quản lý chuồng' })
        });
        const data = await res.json();
        if (data.status === 'success') {
            document.getElementById('statusNotice').innerText = '🤖 Đã duyệt lệnh robot thực thi!';
            refreshFeedStatus();
        }
    } catch (e) {
        console.error('Failed to approve feed action:', e);
    }
}

// =========================================================================
// 8. HEALTH ANALYTICS & EAR TAG OCR DASHBOARD
// =========================================================================
let _currentHealthFilter = 'all';
let _currentEarTagQuery = '';

function filterHealthCategory(category) {
    _currentHealthFilter = category;
    document.querySelectorAll('.health-filter-btn').forEach(btn => btn.classList.remove('active'));
    if (category === 'all') document.getElementById('btnFilterAll')?.classList.add('active');
    else if (category === 'healthy') document.getElementById('btnFilterHealthy')?.classList.add('active');
    else if (category === 'warn') document.getElementById('btnFilterWarn')?.classList.add('active');
    else if (category === 'alert') document.getElementById('btnFilterAlert')?.classList.add('active');
    renderHealthAnalytics();
}

function onSearchEarTag(query) {
    _currentEarTagQuery = (query || '').trim().toLowerCase();
    renderHealthAnalytics();
}

async function focusCowTarget(cowId) {
    try {
        const nextId = (state.focused_cow_id === cowId) ? null : cowId;
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ focused_cow_id: nextId, clear_focus: nextId === null })
        });
        state.focused_cow_id = nextId;
        renderHealthAnalytics();
    } catch (e) {
        console.error('Failed to focus cow target:', e);
    }
}

async function renderHealthAnalytics() {
    try {
        const res = await fetch('/api/health_analytics');
        const data = await res.json();
        if (!data || !Array.isArray(data.cows)) return;

        // Top summary metrics
        const totalEl = document.getElementById('statTotalCount');
        const healthyEl = document.getElementById('statHealthyCount');
        const warnEl = document.getElementById('statWarnCount');
        const alertEl = document.getElementById('statAlertCount');
        const activeBadge = document.getElementById('activeCowsCountBadge');

        if (totalEl) totalEl.innerText = data.total_active_cows || 0;
        if (healthyEl) healthyEl.innerText = data.healthy_count || 0;
        if (warnEl) warnEl.innerText = data.warning_count || 0;
        if (alertEl) alertEl.innerText = data.alert_count || 0;
        if (activeBadge) activeBadge.innerText = `${data.total_active_cows || 0} con`;

        // Always sync quick sidebar header badges & Health tab badge
        const qHealthy = document.getElementById('quickHealthyBadge');
        const qWarn = document.getElementById('quickWarnBadge');
        const qAlert = document.getElementById('quickAlertBadge');
        const tabBadge = document.getElementById('tabNavHealthBadge');
        if (qHealthy) qHealthy.innerText = `🟢 ${data.healthy_count || 0} Khỏe`;
        if (qWarn) qWarn.innerText = `🟡 ${data.warning_count || 0} Cấp 1`;
        if (qAlert) qAlert.innerText = `🔴 ${data.alert_count || 0} Què (C2/C3)`;

        if (tabBadge) {
            const urgentTotal = (data.alert_count || 0) + (data.warning_count || 0);
            if (urgentTotal > 0) {
                tabBadge.style.display = 'inline-block';
                tabBadge.innerText = `${urgentTotal}`;
                tabBadge.style.background = (data.alert_count > 0) ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)';
                tabBadge.style.borderColor = (data.alert_count > 0) ? '#ef4444' : '#f59e0b';
                tabBadge.style.color = (data.alert_count > 0) ? '#ef4444' : '#f59e0b';
            } else {
                tabBadge.style.display = 'none';
            }
        }

        // Filter cows
        let cows = data.cows;
        if (_currentHealthFilter === 'healthy') {
            cows = cows.filter(c => c.health_status === 'HEALTHY');
        } else if (_currentHealthFilter === 'warn') {
            cows = cows.filter(c => (c.health_status || '').includes('WARN') || c.locomotion_score === 1);
        } else if (_currentHealthFilter === 'alert') {
            cows = cows.filter(c => (c.health_status || '').includes('ALERT') || c.locomotion_score >= 2);
        }

        if (_currentEarTagQuery) {
            cows = cows.filter(c => {
                const tagStr = String(c.eartag || '').toLowerCase();
                const idStr = String(c.track_id || '').toLowerCase();
                return tagStr.includes(_currentEarTagQuery) || idStr.includes(_currentEarTagQuery);
            });
        }

        const container = document.getElementById('cowHealthListContainer');
        if (!container) return;

        if (cows.length === 0) {
            container.innerHTML = `
                <div style="text-align:center; color:var(--text-tertiary); font-size:0.75rem; padding:16px 0;">
                    ${data.total_active_cows === 0 ? 'Không có cá thể bò nào trong khung hình.' : 'Không có bò nào khớp bộ lọc.'}
                </div>
            `;
            return;
        }

        let html = '';
        for (const cow of cows) {
            const isFocused = state.focused_cow_id === cow.track_id;
            const locoScore = cow.locomotion_score || 0;
            const healthScore = Number(cow.health_score || 95).toFixed(0);
            const isLocked = Boolean(cow.is_eartag_locked);
            const eartag = cow.eartag;
            const behavior = (cow.behavior || 'Đứng').split('(')[0].trim();

            let borderCol = 'rgba(255,255,255,0.08)';
            let statusBadgeClass = 'count-healthy';
            let statusBadgeText = 'BÌNH THƯỜNG (SCORE 0)';

            if (locoScore === 3 || cow.health_status === 'ALERT_LAMENESS_SEVERE') {
                borderCol = 'rgba(239, 68, 68, 0.4)';
                statusBadgeText = '🔴 QUÈ NẶNG (SCORE 3)';
            } else if (locoScore === 2) {
                borderCol = 'rgba(249, 115, 22, 0.4)';
                statusBadgeText = '🟠 QUÈ RÕ (SCORE 2)';
            } else if (locoScore === 1 || (cow.health_status || '').includes('WARN')) {
                borderCol = 'rgba(234, 179, 8, 0.4)';
                statusBadgeText = '🟡 KHẬP KHIỄNG (SCORE 1)';
            } else {
                borderCol = 'rgba(16, 185, 129, 0.3)';
                statusBadgeText = '🟢 BÌNH THƯỜNG (SCORE 0)';
            }

            const focusStyle = isFocused ? 'border-color:var(--cyan-400); box-shadow: 0 0 10px rgba(0, 242, 254, 0.35); background:rgba(0, 242, 254, 0.06);' : `border-color:${borderCol};`;

            // Ear Tag Badge Display
            let tagBadgeHtml = '';
            if (eartag && isLocked) {
                tagBadgeHtml = `<span style="font-size:0.68rem; background:rgba(16, 185, 129, 0.2); border:1px solid #10b981; color:#10b981; padding:1px 6px; border-radius:4px; font-weight:700; font-family:var(--font-mono)">🏷️ #${eartag} 🔒</span>`;
            } else if (eartag) {
                tagBadgeHtml = `<span style="font-size:0.68rem; background:rgba(234, 179, 8, 0.2); border:1px solid #eab308; color:#eab308; padding:1px 6px; border-radius:4px; font-weight:700; font-family:var(--font-mono)">🏷️ #${eartag}</span>`;
            } else {
                tagBadgeHtml = `<span style="font-size:0.65rem; color:var(--text-tertiary);">Chưa quét thẻ</span>`;
            }

            html += `
                <div onclick="focusCowTarget(${cow.track_id})" style="cursor:pointer; background:rgba(0,0,0,0.35); border:1px solid; border-radius:6px; padding:8px 10px; transition:all 0.2s ease; ${focusStyle}" title="Nhấp để khóa theo dõi riêng con bò này">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <div style="display:flex; align-items:center; gap:6px;">
                            <span style="font-weight:800; font-size:0.80rem; color:#fff;">🐮 Bò #${cow.track_id}</span>
                            ${tagBadgeHtml}
                        </div>
                        <span style="font-size:0.75rem; font-weight:800; color:var(--cyan-400); font-family:var(--font-mono);">${healthScore} pts</span>
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.68rem; color:var(--text-secondary); margin-top:4px;">
                        <span style="font-weight:700; padding:2px 7px; border-radius:4px; background:${locoScore === 3 ? 'rgba(239,68,68,0.22)' : locoScore === 2 ? 'rgba(249,115,22,0.22)' : locoScore === 1 ? 'rgba(234,179,8,0.22)' : 'rgba(16,185,129,0.18)'}; border:1px solid ${locoScore === 3 ? '#ef4444' : locoScore === 2 ? '#f97316' : locoScore === 1 ? '#eab308' : '#10b981'}; color:#fff">${statusBadgeText}</span>
                        <span style="background:rgba(255,255,255,0.08); padding:2px 6px; border-radius:4px; font-weight:600; color:var(--accent-cyan); border:1px solid rgba(0,242,254,0.25)">${behavior}</span>
                    </div>

                    ${cow.mastitis_status === 'mastitis' ? `
                    <div style="margin-top:4px; font-size:0.65rem; color:var(--rose-400); font-weight:700; background:rgba(244,63,94,0.15); border:1px solid var(--rose-400); padding:2px 6px; border-radius:3px;">
                        🥛 Cảnh báo Viêm Vú | Sữa: ${(cow.est_milk_yield_liters || 18).toFixed(1)}L/ngày
                    </div>` : ''}
                </div>
            `;
        }

        container.innerHTML = html;

        // Alerts container
        const alertsContainer = document.getElementById('healthAlertsListContainer');
        const pendingBadge = document.getElementById('pendingAlertsBadge');
        if (alertsContainer) {
            const urgentCows = data.cows.filter(c => (c.health_status || '').includes('ALERT') || c.locomotion_score >= 2 || c.mastitis_status === 'mastitis');
            if (pendingBadge) pendingBadge.innerText = `${urgentCows.length} Cảnh báo`;

            if (urgentCows.length === 0) {
                alertsContainer.innerHTML = `
                    <div style="text-align:center; color:var(--text-tertiary); font-size:0.72rem; padding:12px 0;">
                        Chưa có cảnh báo nào cần duyệt.
                    </div>
                `;
            } else {
                let alertHtml = '';
                for (const u of urgentCows) {
                    const tagLabel = u.eartag ? `(Thẻ: #${u.eartag})` : '';
                    alertHtml += `
                        <div style="background:rgba(239, 68, 68, 0.12); border:1px solid rgba(239, 68, 68, 0.35); border-radius:4px; padding:6px 8px; font-size:0.68rem;">
                            <div style="font-weight:700; color:var(--rose-400); display:flex; justify-content:space-between;">
                                <span>🚨 Bò #${u.track_id} ${tagLabel}</span>
                                <span>${u.locomotion_score >= 2 ? 'Què chân' : 'Bất thường'}</span>
                            </div>
                            <div style="color:var(--text-secondary); margin-top:2px;">
                                ${u.recommendation || 'Cần kiểm tra móng và khám thú y.'}
                            </div>
                        </div>
                    `;
                }
                alertsContainer.innerHTML = alertHtml;
            }
        }

    } catch (err) {
        console.error('Failed to render health analytics:', err);
    }
}

// 9. Periodic Background Workers
setInterval(() => {
    renderHealthAnalytics();

    const feedPanel = document.getElementById('panelFeed');
    if (feedPanel && feedPanel.classList.contains('active')) {
        refreshFeedStatus();
    }
}, 1200);



