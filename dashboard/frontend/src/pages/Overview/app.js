/**
 * AI Cow Monitoring — Dashboard Application Logic
 *
 * Features:
 * - Page navigation with sidebar
 * - Tab switching for Feed Monitoring page
 * - TMR Ration Calculator with live API calls
 * - Real-time clock and KPI updates
 * - WebSocket connection for live data (when backend is running)
 */

// ============================================================
// Navigation
// ============================================================
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        const page = item.dataset.page;

        // Update nav active state
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        item.classList.add('active');

        // Show target page
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(`page-${page}`);
        if (target) target.classList.add('active');

        // Update header title
        const titles = {
            'overview': 'Tổng quan Trang trại',
            'live-camera': 'Camera Live Stream',
            'cow-detail': 'Chi tiết Bò',
            'health-alerts': 'Cảnh báo Sức khỏe',
            'feed-monitoring': 'Giám sát Thức ăn',
            'robot-tasks': 'Quản lý Robot',
            'settings': 'Cài đặt Hệ thống',
        };
        document.getElementById('page-title').textContent = titles[page] || page;
    });
});

// ============================================================
// Tab Switching (Feed Monitoring)
// ============================================================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;

        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        const target = document.getElementById(`tab-${tab}`);
        if (target) target.classList.add('active');
    });
});

// ============================================================
// Real-time Clock
// ============================================================
function updateClock() {
    const now = new Date();
    const options = {
        weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    };
    const clockEl = document.getElementById('header-clock');
    if (clockEl) {
        clockEl.textContent = now.toLocaleDateString('vi-VN', options);
    }
}
updateClock();
setInterval(updateClock, 1000);

// ============================================================
// TMR Ration Calculator
// ============================================================
const rationForm = document.getElementById('ration-form');
if (rationForm) {
    rationForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const numCows = parseInt(document.getElementById('input-num-cows').value);
        const cowWeight = parseFloat(document.getElementById('input-cow-weight').value);
        const milkYield = parseFloat(document.getElementById('input-milk-yield').value);

        // Calculate locally (same formula as backend)
        const dmiPerCow = (0.025 * cowWeight) + (0.1 * milkYield);
        const totalDmi = dmiPerCow * numCows;

        const ingredients = [
            { name: 'Cỏ Voi / Ủ Chua', ratio: 0.40, dm: 0.30 },
            { name: 'Cỏ Alfalfa / Rơm', ratio: 0.20, dm: 0.85 },
            { name: 'Bột Ngô / Cám Mì', ratio: 0.25, dm: 0.88 },
            { name: 'Bã Đậu Nành', ratio: 0.13, dm: 0.90 },
            { name: 'Khoáng / Premix Vitamin', ratio: 0.02, dm: 0.95 },
        ];

        let totalFresh = 0;
        const recipe = ingredients.map(ing => {
            const dmiKg = totalDmi * ing.ratio;
            const freshKg = dmiKg / ing.dm;
            totalFresh += freshKg;
            return { ingredient: ing.name, dmi_kg: dmiKg, fresh_weight_kg: freshKg };
        });

        recipe.forEach(r => {
            r.percentage = (r.fresh_weight_kg / totalFresh) * 100;
        });

        // Update summary
        document.getElementById('ration-dmi-per-cow').textContent = dmiPerCow.toFixed(2) + ' kg';
        document.getElementById('ration-total-dmi').textContent = totalDmi.toFixed(1) + ' kg';
        document.getElementById('ration-total-fresh').textContent = totalFresh.toFixed(0) + ' kg';
        document.getElementById('ration-dmi-badge').textContent = `DMI: ${dmiPerCow.toFixed(1)} kg/con`;

        // Update table
        const tbody = document.getElementById('ration-table-body');
        tbody.innerHTML = recipe.map(r => `
            <tr>
                <td>${r.ingredient}</td>
                <td>${r.dmi_kg.toFixed(1)}</td>
                <td><strong>${r.fresh_weight_kg.toFixed(0)}</strong></td>
                <td>${r.percentage.toFixed(1)}%</td>
            </tr>
        `).join('');

        // Update footer
        const tfoot = document.getElementById('ration-table-foot');
        tfoot.style.display = '';
        document.getElementById('ration-foot-dmi').textContent = totalDmi.toFixed(1);
        document.getElementById('ration-foot-fresh').textContent = totalFresh.toFixed(0);

        // Animate the button
        const btn = document.getElementById('btn-calculate');
        btn.textContent = '✅ Đã tính xong!';
        setTimeout(() => { btn.textContent = '🧮 Tính toán Khẩu phần'; }, 2000);
    });
}

// ============================================================
// KPI Demo Values (Replace with WebSocket data in production)
// ============================================================
function setDemoKPIs() {
    const kpis = {
        'kpi-total-cows': '48',
        'kpi-cameras': '3/4',
        'kpi-alerts': '2',
        'kpi-health': '87',
        'kpi-feed': '62%',
        'kpi-robot': '0',
    };
    Object.entries(kpis).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    });
    document.getElementById('alert-badge').textContent = '2';
}
setDemoKPIs();

// ============================================================
// WebSocket Connection (auto-connect when backend is running)
// ============================================================
let ws = null;

function connectWebSocket() {
    try {
        ws = new WebSocket(`ws://${location.hostname}:8000/ws`);

        ws.onopen = () => {
            console.log('[WS] Connected to backend');
            document.querySelector('.status-dot').classList.add('online');
            document.querySelector('.status-text').textContent = 'Đã kết nối backend';
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                handleRealtimeUpdate(data);
            } catch (e) {
                console.warn('[WS] Invalid message:', event.data);
            }
        };

        ws.onclose = () => {
            console.log('[WS] Disconnected, retrying in 5s...');
            document.querySelector('.status-text').textContent = 'Hệ thống hoạt động (offline)';
            setTimeout(connectWebSocket, 5000);
        };

        ws.onerror = () => {
            ws.close();
        };
    } catch (e) {
        setTimeout(connectWebSocket, 5000);
    }
}

function handleRealtimeUpdate(data) {
    // Update KPIs, alerts, feed levels from live backend data
    if (data.type === 'kpi') {
        Object.entries(data.values).forEach(([id, value]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        });
    }
    if (data.type === 'alert') {
        document.getElementById('alert-badge').textContent = data.count || '0';
    }
}

// Attempt WebSocket connection after page load
setTimeout(connectWebSocket, 1000);

console.log('[AI Cow Monitoring] Dashboard loaded');

