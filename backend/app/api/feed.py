"""Feed monitoring & ration calculation API endpoints."""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class RationRequest(BaseModel):
    """Request body for TMR ration calculation."""
    cow_weight_kg: float = 550.0
    milk_yield_kg: float = 20.0
    num_cows: int = 50


class IngredientResult(BaseModel):
    ingredient: str
    dmi_kg: float
    fresh_weight_kg: float
    percentage_in_mix: float


class RationResponse(BaseModel):
    num_cows: int
    dmi_per_cow_kg: float
    total_dmi_group_kg: float
    total_fresh_weight_to_mix_kg: float
    recipe: list[IngredientResult]


@router.get("/troughs")
async def list_troughs():
    """Get all monitored troughs with current feed levels."""
    return {"troughs": [], "total": 0}


@router.get("/troughs/{trough_id}")
async def get_trough_status(trough_id: str):
    """Get current feed level for a specific trough."""
    return {
        "trough_id": trough_id,
        "feed_level_kg": 0.0,
        "feed_level_percent": 0.0,
        "accessibility_ratio": 0.0,
        "last_updated": None,
        "decision": "no_data",
    }


@router.post("/ration/calculate")
async def calculate_ration(request: RationRequest) -> RationResponse:
    """Calculate TMR ration recipe based on herd parameters.

    Sử dụng công thức DMI = 0.025 × Weight + 0.1 × Milk_yield
    để tính lượng vật chất khô cần thiết, rồi phân bổ theo tỉ lệ
    nguyên liệu TMR chuẩn cho bò sữa Việt Nam.
    """
    dmi_per_cow = (0.025 * request.cow_weight_kg) + (0.1 * request.milk_yield_kg)
    total_dmi = dmi_per_cow * request.num_cows

    ingredients = [
        {"name": "Cỏ Voi / Ủ Chua", "ratio": 0.40, "dm": 0.30},
        {"name": "Cỏ Alfalfa / Rơm", "ratio": 0.20, "dm": 0.85},
        {"name": "Bột Ngô / Cám Mì", "ratio": 0.25, "dm": 0.88},
        {"name": "Bã Đậu Nành", "ratio": 0.13, "dm": 0.90},
        {"name": "Khoáng / Premix Vitamin", "ratio": 0.02, "dm": 0.95},
    ]

    recipe = []
    total_fresh = 0.0
    for ing in ingredients:
        dmi_kg = total_dmi * ing["ratio"]
        fresh_kg = dmi_kg / ing["dm"]
        total_fresh += fresh_kg
        recipe.append({
            "ingredient": ing["name"],
            "dmi_kg": round(dmi_kg, 2),
            "fresh_weight_kg": round(fresh_kg, 2),
            "percentage_in_mix": 0.0,
        })

    for item in recipe:
        item["percentage_in_mix"] = round((item["fresh_weight_kg"] / total_fresh) * 100, 2)

    return RationResponse(
        num_cows=request.num_cows,
        dmi_per_cow_kg=round(dmi_per_cow, 2),
        total_dmi_group_kg=round(total_dmi, 2),
        total_fresh_weight_to_mix_kg=round(total_fresh, 2),
        recipe=[IngredientResult(**r) for r in recipe],
    )


@router.get("/history")
async def feed_history(trough_id: str = None, hours: int = 24):
    """Get historical feed level data."""
    return {"trough_id": trough_id, "hours": hours, "measurements": []}

