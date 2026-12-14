from fastapi import APIRouter, Query
from typing import Dict, Any, List
from app.services.weather_service import weather_service

router = APIRouter(prefix="/weather", tags=["Live Weather & Rainfall Intelligence"])

@router.get("/current", response_model=Dict[str, Any])
def get_current_weather(
    lat: float = Query(26.1445, description="Latitude coordinate"),
    lon: float = Query(91.7362, description="Longitude coordinate")
):
    """
    Get live real-time weather and rainfall telemetry for specified coordinates via OpenWeatherMap.
    """
    return weather_service.get_live_weather(lat, lon)

@router.get("/regional", response_model=List[Dict[str, Any]])
def get_regional_weather():
    """
    Get live weather & rainfall conditions across all 9 strategic North Eastern state hubs.
    """
    return weather_service.get_regional_weather()

@router.get("/status")
def get_weather_service_status():
    return {
        "service": "OpenWeatherMap Live Rainfall & Hazard Telemetry",
        "api_configured": bool(weather_service.api_key),
        "active_hubs_tracked": 9,
        "cache_ttl_seconds": weather_service._cache_ttl_seconds
    }
