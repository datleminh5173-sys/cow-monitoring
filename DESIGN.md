# Design System: Dairy Cow Vision IOC (Google Stitch Specification)
**Project Title:** SUMO ROBOTIC - Cow Monitoring Intelligent Operations Center  
**Platform:** Web Desktop (1440x900 viewport primary, responsive to 768px and 390px)  
**Style Direction:** Nordic Industrial Agritech & Heavy Telemetry (DeLaval / Palantir inspired)  
**Philosophy:** "Color on data, not on chrome" — 95% neutral dark obsidian with 5% semantic biological accents.

---

## 1. Atmosphere & Vibe
- **Character:** Dense, technical, authoritative, utilitarian, clinical.
- **Surface Elevation:** Flat. No fuzzy floating drop-shadows on panels at rest. Surfaces are separated strictly by tone steps and subtle 1px hairline rules.
- **Anti-Slop Directives:** Strict rejection of violet/indigo gradients, floating blurry glassmorphism, emoji UI icons, looping bouncing animations, and uppercase micro-labels.

---

## 2. Color System & Semantic Biological Roles

| Token Name | Hex Code | Visual Character | Functional Role |
| :--- | :--- | :--- | :--- |
| `--ground` | `#080a0f` | Deep Obsidian | Canvas ground and full-viewport backdrop |
| `--surface` | `#0b0e16` | Dark Technical Slate | Container panels and card surfaces |
| `--raised` | `#111624` | Elevated Navy Slate | Active card states, table rows, and secondary trays |
| `--border` | `rgba(255, 255, 255, 0.08)` | Subtle Hairline | Structural 1px separation between components |
| `--border-active` | `rgba(56, 189, 248, 0.4)` | Crisp Steel Accent | Active selected card border |
| `--text-primary` | `#f8fafc` | Crisp White | Headings, primary metrics, and active labels |
| `--text-secondary` | `#94a3b8` | Muted Steel Slate | Subtitles, descriptions, and secondary metadata |
| `--text-muted` | `#64748b` | Dim Slate | Timestamps, units, and tertiary telemetry |
| `--color-emerald` | `#10b981` | Pasture Emerald | Normal herd health, BioSafe verified status, OCR success |
| `--color-crimson` | `#f43f5e` | Crimson Hazard | Lameness alerts, Sprecher score >= 3.0, KVK hoof trimming |
| `--color-amber` | `#f59e0b` | Tactical Amber | Hyperthermia fever (>39.5°C), TMR bunk refusal, low activity |
| `--color-sky` | `#38bdf8` | Cobalt Sky | Estrus mounting behavior, 4–8h AI Tech breeding window |
| `--color-cyan` | `#06b6d4` | Cool Steel Cyan | RTSP camera telemetry, 4K OCR scanning, YOLO-Pose v11x |

---

## 3. Typography Architecture

- **Primary Sans (Prose & UI):** `DM Sans`, `Inter`, system-ui, sans-serif.
  - Sentence case strictly enforced (No uppercase tracking).
  - Sizes: Title 20px / Section 14px / Body 13px / Metadata 12px (strictly >= 12px for WCAG AA 4.5:1).
- **Tabular Monospace (Telemetry & Numbers):** `JetBrains Mono`, `ui-monospace`, monospace.
  - Used **strictly** for tabular figures (`tabular-nums`), cow IDs (`#VN-8842`), RFID chips, camera resolutions, and timestamps (`14:22:15`).

---

## 4. Geometry & Elevation
- **Border Radius:**
  - Cards & Panels: `rounded-xl` (12px)
  - Interactive Buttons & Pills: `rounded-lg` (8px)
  - Status Indicators: `rounded-full` (solid, non-pulsing dots)
- **Elevation:** Flat 0px shadow. Overlays and active floating menus use `shadow-xl` with dark border.

---

## 5. Component Specifications (Stitch Blueprint)

### A. Executive KPI Bar (Top 4 Cards)
- 4 grid columns displaying key operational metrics:
  1. *Total Herd*: `1,840` cows · `99.2% normal` · 24 AI cams · 5 cases pending.
  2. *Gait Diagnosis (Sprecher)*: `2` lame cows · `Sprecher >= 3.0` · KVK hoof trimming needed.
  3. *TMR Feed Bunk & Temp*: `2` abnormal cows · `1 bunk refusal · 1 fever 39.9°C`.
  4. *Estrus Crossover*: `1` mounting cow · `4–8h breeding window` · Notify AI Tech.

### B. Barn Selector Matrix
- Grouped pill buttons with alert count badges:
  - `All Barns (1,840)` [5]
  - `Barn 01` [3], `Barn 02` [1], `Barn 03` [1], `Barn 04` [395], `Barn 05` [212], `Rotary 72` [450], `Quarantine T-02` [18]
  - Quick action: `Open 2D Barn CAD Layout (166m) ↗`.

### C. Clinical Queue (Left Column - 40%)
- Quick ear-tag search input.
- Category filters: All, Lameness, Inactivity, Estrus.
- Alert cards featuring a 4px solid left-accent color stripe corresponding to medical pathology (Red = Lameness, Amber = Fever/Feeding, Sky = Estrus).

### D. RTSP Video & Clinical Dossier (Right Column - 60%)
- 16:9 RTSP live video player with matte OSD overlay and Skeleton Keypoint toggle.
- Clinical Examination Console with 2 tabs:
  - *Individual Clinical Dossier*: Big Cow ID `#VN-8842`, 4 diagnostic metric tiles (Gait score, affected limb, thermal & rumination, OCR reliability), veterinary protocol recommendation, and prominent action button `[Confirm On-Site Inspection Completed]`.
  - *AI Real-Time Event Bus*: 30 FPS synchronized event stream.
