-- =============================================================================
-- AI COW MONITORING — Database Schema
-- =============================================================================
-- SQLite / PostgreSQL compatible

-- ---- Cow Registry ----
CREATE TABLE IF NOT EXISTS cows (
    cow_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    rfid_tag TEXT DEFAULT '',
    ear_tag_text TEXT DEFAULT '',
    breed TEXT DEFAULT '',
    birth_date TEXT,
    weight_kg REAL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'sold', 'deceased')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---- Camera Configuration ----
CREATE TABLE IF NOT EXISTS cameras (
    camera_id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    location TEXT DEFAULT '',
    camera_type TEXT DEFAULT 'rgb' CHECK (camera_type IN ('rgb', 'rgbd')),
    resolution_w INTEGER DEFAULT 1920,
    resolution_h INTEGER DEFAULT 1080,
    fps REAL DEFAULT 25.0,
    enabled INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---- Tracking Logs ----
CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    camera_id TEXT NOT NULL REFERENCES cameras(camera_id),
    track_id INTEGER NOT NULL,
    cow_id TEXT REFERENCES cows(cow_id),
    frame_id INTEGER NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    bbox_x1 REAL, bbox_y1 REAL, bbox_x2 REAL, bbox_y2 REAL,
    confidence REAL,
    model_version TEXT
);

-- ---- Behavior Events ----
CREATE TABLE IF NOT EXISTS behavior_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cow_id TEXT NOT NULL REFERENCES cows(cow_id),
    camera_id TEXT REFERENCES cameras(camera_id),
    behavior TEXT NOT NULL CHECK (behavior IN ('standing', 'lying', 'walking', 'feeding', 'drinking', 'unknown')),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    duration_seconds REAL,
    confidence REAL,
    model_version TEXT
);

-- ---- Health Alerts ----
CREATE TABLE IF NOT EXISTS health_alerts (
    alert_id TEXT PRIMARY KEY,
    cow_id TEXT NOT NULL REFERENCES cows(cow_id),
    camera_id TEXT REFERENCES cameras(camera_id),
    alert_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('monitor', 'check_required', 'urgent_check')),
    message TEXT NOT NULL,
    confidence REAL,
    health_score REAL,
    evidence_clip_path TEXT,
    acknowledged INTEGER DEFAULT 0,
    acknowledged_by TEXT DEFAULT '',
    acknowledged_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---- Feed Measurements ----
CREATE TABLE IF NOT EXISTS feed_measurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    camera_id TEXT NOT NULL REFERENCES cameras(camera_id),
    trough_id TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    volume_m3 REAL,
    weight_kg REAL,
    feed_level_percent REAL,
    accessibility_ratio REAL,
    feed_type TEXT DEFAULT 'tmr',
    density_kg_m3 REAL,
    confidence REAL,
    model_version TEXT
);

-- ---- Feed Decisions ----
CREATE TABLE IF NOT EXISTS feed_decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    camera_id TEXT NOT NULL,
    trough_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add_feed', 'push_feed', 'collect_leftover', 'no_action')),
    priority TEXT NOT NULL,
    reason TEXT,
    confidence REAL,
    feed_level_kg REAL,
    accessibility_ratio REAL,
    approved INTEGER DEFAULT 0,
    approved_by TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    executed_at TIMESTAMP
);

-- ---- Ration Recipes ----
CREATE TABLE IF NOT EXISTS ration_recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    num_cows INTEGER NOT NULL,
    cow_weight_kg REAL NOT NULL,
    milk_yield_kg REAL NOT NULL,
    dmi_per_cow_kg REAL,
    total_dmi_group_kg REAL,
    total_fresh_weight_kg REAL,
    recipe_json TEXT,  -- JSON array of ingredients
    created_by TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---- Robot Tasks ----
CREATE TABLE IF NOT EXISTS robot_tasks (
    command_id TEXT PRIMARY KEY,
    action TEXT NOT NULL,
    target_zone TEXT DEFAULT '',
    parameters_json TEXT,
    status TEXT DEFAULT 'created' CHECK (status IN ('created', 'approved', 'running', 'succeeded', 'failed', 'cancelled')),
    approved_by TEXT DEFAULT '',
    result TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- ---- Model Registry ----
CREATE TABLE IF NOT EXISTS model_registry (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_name TEXT NOT NULL,
    model_version TEXT NOT NULL,
    task TEXT NOT NULL,
    dataset_version TEXT,
    checkpoint_path TEXT,
    metrics_json TEXT,
    checksum TEXT,
    deployed INTEGER DEFAULT 0,
    deployed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(model_name, model_version)
);

-- ---- Indexes ----
CREATE INDEX IF NOT EXISTS idx_tracks_camera_time ON tracks(camera_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_behavior_cow_time ON behavior_events(cow_id, start_time);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON health_alerts(severity, acknowledged);
CREATE INDEX IF NOT EXISTS idx_feed_trough_time ON feed_measurements(trough_id, timestamp);

