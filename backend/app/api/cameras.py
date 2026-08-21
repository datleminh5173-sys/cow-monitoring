"""Camera management API endpoints."""

from fastapi import APIRouter

router = APIRouter()


@router.get("/")
async def list_cameras():
    """Get all configured cameras."""
    return {"cameras": [], "total": 0}


@router.get("/{camera_id}/status")
async def get_camera_status(camera_id: str):
    """Get camera health status."""
    return {"camera_id": camera_id, "status": "offline", "fps": 0}

