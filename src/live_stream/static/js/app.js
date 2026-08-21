/**
 * Cow Monitoring AI - Reactive Frontend Controller & Stream Watchdog
 */

let state = {
    mode: 'all_in_one',
    conf: 0.15,
    conf_kpt: 0.15,
    iou_filter: 0.60,
    imgsz: 640,
    model_name: '',
    model_path: '',
    presets: {},
    videos: [],
    current_video: '',
    layer_mask: true,
    layer_skeleton: true,
    layer_box: true,
    layer_id: true,
    layer_health: true,
    anti_duplicate: true,
    health_data: []
};

// 1. Live Stream Connection & Error Recovery
let isReconnecting = false;

function setupLiveFeedWatchdog() {
    const liveFeedEl = document.getElementById('liveFeed');
    if (!liveFeedEl) return;

    liveFeedEl.onerror = () => {
        if (isReconnecting) return;
        isReconnecting = true;
        console.warn('Live stream connection interrupted, reconnecting in 1s...');
        setTimeout(() => {
            liveFeedEl.src = '/video_feed?t=' + Date.now();
            isReconnecting = false;
        }, 1000);
    };

    liveFeedEl.onload = () => {
        isReconnecting = false;
    };
}

// 1.1 Sidebar Tab Controller
function switchSidebarTab(tabName) {
    const tabs = [
        { id: 'controls', navId: 'tabNavControls', panelId: 'panelControls' },
        { id: 'models', navId: 'tabNavModels', panelId: 'panelModels' },
        { id: 'health', navId: 'tabNavHealth', panelId: 'panelHealth' },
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

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setupLiveFeedWatchdog();
        initSidebarTab();
    });
} else {
    setupLiveFeedWatchdog();
    initSidebarTab();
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

function updateUI() {
    // Stats
    document.getElementById('statCurrCows').innerText = `${state.current_cow_count || 0} con`;
    document.getElementById('statTotalCows').innerText = `${state.total_unique_cows || 0} con`;
    document.getElementById('fpsBadge').innerText = `${(state.current_fps || 0).toFixed(1)} FPS`;
    
    // Sliders
    document.getElementById('sliderConf').value = state.conf;
    document.getElementById('confVal').innerText = state.conf.toFixed(2);
    document.getElementById('sliderConfKpt').value = state.conf_kpt;
    document.getElementById('confKptVal').innerText = state.conf_kpt.toFixed(2);
    document.getElementById('sliderIoU').value = state.iou_filter_thresh || state.iou_filter || 0.60;
    document.getElementById('iouVal').innerText = (state.iou_filter_thresh || state.iou_filter || 0.60).toFixed(2);
    
    // Mode UI
    updateModeTabs();
    updateViewModeUI();
    
    // Imgsz buttons
    document.querySelectorAll('.btn-opt:not(.btn-flt)').forEach(btn => btn.classList.remove('active'));
    const activeImgBtn = document.getElementById(`btnImg${state.imgsz}`);
    if (activeImgBtn) activeImgBtn.classList.add('active');

    // Image Enhancement Filter buttons
    document.querySelectorAll('.btn-flt').forEach(btn => btn.classList.remove('active'));
    const currentFlt = state.image_filter || 'normal';
    const activeFltBtn = document.getElementById(`btnFilter_${currentFlt}`);
    if (activeFltBtn) activeFltBtn.classList.add('active');

    // Sync FPS Selector
    const fpsSel = document.getElementById('fpsSelect');
    if (fpsSel && state.target_fps) {
        fpsSel.value = String(state.target_fps);
    }

    // Layers
    updateToggleChips();

    // Health & Diagnostics Analytics
    renderHealthAnalytics();

    // Models & Videos list
    renderModelList();
    renderVideoList();
    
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
    setChip('chipMask', 'statusMask', !!state.layer_mask);
    setChip('chipSkeleton', 'statusSkeleton', !!state.layer_skeleton);
    setChip('chipBox', 'statusBox', !!state.layer_box);
    setChip('chipId', 'statusId', !!state.layer_id);
    setChip('chipHealth', 'statusHealth', !!state.layer_health);
    setChip('chipDepth', 'statusDepth', !!state.layer_depth);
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

        return `
            <div class="cow-health-card ${isFocused ? 'focused-cow-card' : ''}" 
                 onclick="toggleFocusCow(${cow.track_id})"
                 title="${isFocused ? 'Nhấn để hủy soi - Hiện lại tất cả bò' : 'Nhấn để soi riêng con bò này (ẩn các con khác)'}"
                 style="border:1.5px solid ${cardBorder}; background:${cardBg}; border-radius:8px; padding:10px; transition:all 0.2s ease; cursor:pointer; margin-bottom:8px; ${opacityStyle} ${transformStyle}">
                
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px">
                    <div style="font-weight:700; font-size:0.85rem; color:#fff; display:flex; align-items:center; gap:6px">
                        <span>🐄 Bò #${cow.track_id}</span>
                        <span style="font-size:0.7rem; font-weight:600; padding:2px 6px; border-radius:4px; background:rgba(0,242,254,0.15); color:var(--accent-cyan)">
                            ${cow.behavior || 'Đứng'}
                        </span>
                        ${isFocused ? '<span style="font-size:0.65rem; background:var(--accent-cyan); color:#000; font-weight:800; padding:1px 5px; border-radius:3px">🎯 ĐANG SOI</span>' : ''}
                    </div>
                    <div style="font-size:0.95rem; font-weight:800; color:${scoreColor}">
                        ${cow.health_score || 95}<span style="font-size:0.65rem; color:var(--text-sub)">/100</span>
                    </div>
                </div>

                <div style="font-size:0.75rem; margin-bottom:4px; font-weight:600; color:${scoreColor}">
                    ${cow.health_label || '🟢 Khỏe mạnh'}
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; font-size:0.68rem; color:var(--text-sub); margin-bottom:6px; background:rgba(0,0,0,0.25); padding:6px; border-radius:4px">
                    <div>📐 Sống lưng: <strong style="color:#fff">${cow.back_arch_angle || 172}°</strong></div>
                    <div>⚖️ Lệch bước: <strong style="color:#fff">${cow.step_asy…13676 tokens truncated… {
        ctx.drawImage(editor.image, 0, 0, editor.imgWidth, editor.imgHeight);
    }

    // 2. Draw Each Cow Object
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

        // 3. Draw Skeleton Connections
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

        // 4. Draw Keypoint Dots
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

    ctx.restore();
}

async function saveImprovedFrame(autoLearn = false) {
    const statusText = document.getElementById('editorStatusText');
    if (statusText) statusText.innerText = autoLearn ? '⚡ Đang lưu & Model đang tự học...' : '💾 Đang lưu dữ liệu vào data/active/framcai_tien...';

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
            closeKeypointEditor(true);
            const notice = document.getElementById('statusNotice');
            if (notice) {
                notice.innerText = `🎉 ${data.message} ${autoLearn ? '(Model đã tự học 1 batch)' : ''}`;
            }
            fetchImprovedStats();
        } else {
            alert('Lỗi lưu frame: ' + (data.message || 'Lỗi server'));
        }
    } catch (err) {
        console.error('Failed to save improved frame:', err);
        alert('Lỗi kết nối khi lưu: ' + err.message);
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

        // Update Speed Select
        const speedSel = document.getElementById('speedSelect');
        if (speedSel && document.activeElement !== speedSel) {
            speedSel.value = String(player.playback_speed);
        }

    } catch (err) {
        console.warn('Player poll error:', err);
    }
}

async function playerTogglePlay() {
    try {
        const res = await fetch('/api/player_toggle', { method: 'POST' });
        const data = await res.json();
        player.is_paused = data.is_paused;
        const playIcon = document.getElementById('playIcon');
        if (playIcon) playIcon.innerText = player.is_paused ? '▶️' : '⏸️';
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = player.is_paused ? '⏸️ Video đã tạm dừng' : '▶️ Video đang phát';
    } catch (err) {
        console.error('Play toggle error:', err);
    }
}

async function playerReplay() {
    try {
        await fetch('/api/player_replay', { method: 'POST' });
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = '🔄 Đã phát lại video từ đầu';
    } catch (err) {
        console.error('Replay error:', err);
    }
}

async function playerStep(delta) {
    try {
        await fetch('/api/player_step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ delta })
        });
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `⏭️ Đã chuyển ${delta > 0 ? '+' : ''}${delta} frame`;
    } catch (err) {
        console.error('Step error:', err);
    }
}

async function playerJump(deltaSeconds) {
    const deltaFrames = Math.round(deltaSeconds * (player.fps || 30.0));
    await playerStep(deltaFrames);
}

async function playerSetSpeed(speedVal) {
    const spd = parseFloat(speedVal) || 1.0;
    try {
        await fetch('/api/player_speed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ speed: spd })
        });
        player.playback_speed = spd;
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `⚡ Tốc độ phát: ${spd}x`;
    } catch (err) {
        console.error('Speed error:', err);
    }
}

async function setTargetFps(fpsVal) {
    const fps = parseInt(fpsVal) || 30;
    state.target_fps = fps;
    const fpsSel = document.getElementById('fpsSelect');
    if (fpsSel) fpsSel.value = String(fps);

    try {
        await fetch('/api/player_fps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fps: fps })
        });
        const notice = document.getElementById('statusNotice');
        const fpsLabel = fps >= 500 ? '♾️ MAX (Uncapped)' : `${fps} FPS`;
        if (notice) notice.innerText = `🎯 Đã đổi tốc độ khung hình: ${fpsLabel}`;
    } catch (err) {
        console.error('FPS error:', err);
    }
}

async function playerToggleLoop() {
    const nextLoop = !player.loop;
    try {
        await fetch('/api/player_loop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ loop: nextLoop })
        });
        player.loop = nextLoop;
        fetchPlayerState();
        const notice = document.getElementById('statusNotice');
        if (notice) notice.innerText = `🔁 Lặp lại video: ${nextLoop ? 'BẬT' : 'TẮT'}`;
    } catch (err) {
        console.error('Loop error:', err);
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

    function sendSeek(pct) {
        fetch('/api/player_seek', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ percent: pct })
        }).catch(console.warn);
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

        // Throttle backend calls during drag (every 60ms)
        if (!scrubThrottleTimeout) {
            scrubThrottleTimeout = setTimeout(() => {
                sendSeek(pct);
                scrubThrottleTimeout = null;
            }, 60);
        }
    }

    window.addEventListener('mousemove', onScrubMove);
    window.addEventListener('touchmove', onScrubMove, { passive: false });

    // End Dragging
    function onScrubEnd(e) {
        if (!isScrubbing) return;
        isScrubbing = false;
        container.classList.remove('dragging');
        if (tooltip) tooltip.style.display = 'none';
        if (hoverLine) hoverLine.style.width = '0%';

        const pct = calculatePercentFromEvent(e);
        sendSeek(pct);
        setTimeout(fetchPlayerState, 150);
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
    // A. Editor Keyboard Shortcuts (Active when Keypoint Editor is Open)
    // -------------------------------------------------------------------------
    if (editor && editor.isOpen) {
        if (e.ctrlKey && (e.key === 's' || e.key === 'S')) {
            e.preventDefault();
            saveImprovedFrame(false);
            return;
        }

        const key = e.key.toLowerCase();
        if (e.key === 'Escape') {
            e.preventDefault();
            closeKeypointEditor(true);
        } else if (key === 'z') {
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

// Initial Sync
fetchState();
setInterval(fetchState, 1500);



