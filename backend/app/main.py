"""AI Cow Monitoring — FastAPI Backend Application.

Serves REST API and WebSocket endpoints for:
  - Live camera streaming with detection overlays
  - Cow tracking data and pose results
  - Health alerts and behavior timelines
  - Feed monitoring and ration calculations
  - Robot task management

Usage:
    uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

app = FastAPI(
    title="AI Cow Monitoring API",
    description="Hệ thống giám sát bò thông minh bằng AI — API Backend",
    version="0.1.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS — allow dashboard frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Import API routers ----
from backend.app.api.cows import router as cows_router
from backend.app.api.cameras import router as cameras_router
from backend.app.api.alerts import router as alerts_router
from backend.app.api.feed import router as feed_router

app.include_router(cows_router, prefix="/api/cows", tags=["Cows"])
app.include_router(cameras_router, prefix="/api/cameras", tags=["Cameras"])
app.include_router(alerts_router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(feed_router, prefix="/api/feed", tags=["Feed"])

# ---- Serve dashboard static files ----
DASHBOARD_DIR = PROJECT_ROOT / "dashboard" / "frontend"
if DASHBOARD_DIR.exists():
    app.mount("/", StaticFiles(directory=str(DASHBOARD_DIR), html=True), name="dashboard")


@app.get("/api/health")
async def health_check():
    """API health check endpoint."""
    return {"status": "ok", "version": "0.1.0"}


@app.on_event("startup")
async def startup():
    print(f"[Backend] AI Cow Monitoring API started")
    print(f"[Backend] Dashboard: http://localhost:8000")
    print(f"[Backend] API Docs: http://localhost:8000/api/docs")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )

