import time
import logging
import requests
from typing import Dict, Any, List, Optional, Tuple
from config import settings

logger = logging.getLogger(__name__)

# Key Northeastern Strategic Hubs
NER_REGIONAL_CENTERS = [
    {"name": "Guwahati Hub", "state": "Assam", "lat": 26.1445, "lon": 91.7362, "type": "Primary Logistics Gateway"},
    {"name": "Shillong Station", "state": "Meghalaya", "lat": 25.5788, "lon": 91.8933, "type": "High Altitude Depot"},
    {"name": "Silchar Corridor", "state": "Assam", "lat": 24.8333, "lon": 92.7789, "type": "Barak Valley Gateway"},
    {"name": "Gangtok Transit", "state": "Sikkim", "lat": 27.3389, "lon": 88.6065, "type": "Mountain Forward Base"},
    {"name": "Itanagar Base", "state": "Arunachal Pradesh", "lat": 27.0844, "lon": 93.6053, "type": "Northern Border Hub"},
    {"name": "Kohima Station", "state": "Nagaland", "lat": 25.6751, "lon": 94.1086, "type": "High Altitude Junction"},
    {"name": "Imphal Depot", "state": "Manipur", "lat": 24.8170, "lon": 93.9368, "type": "Valley Distribution Base"},
    {"name": "Aizawl Outpost", "state": "Mizoram", "lat": 23.7271, "lon": 92.7176, "type": "Southern Hill Sector"},
    {"name": "Agartala Station", "state": "Tripura", "lat": 23.8315, "lon": 91.2868, "type": "Border Logistics Depot"}
]

class WeatherService:
    def __init__(self):
        self.api_key = settings.OPENWEATHERMAP_API_KEY
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._cache_ttl_seconds = 600  # 10 minutes cache per location
        
    def _cache_key(self, lat: float, lon: float) -> str:
        return f"{round(lat, 2)}_{round(lon, 2)}"

    def get_live_weather(self, lat: float, lon: float) -> Dict[str, Any]:
        """
        Fetches real-time weather & rainfall from OpenWeatherMap API with caching and fallback.
        """
        key = self._cache_key(lat, lon)
        now = time.time()
        
        # Return cached if still valid
        if key in self._cache:
            cached_data, timestamp = self._cache[key]["data"], self._cache[key]["timestamp"]
            if (now - timestamp) < self._cache_ttl_seconds:
                return cached_data

        # Fetch from OpenWeatherMap
        if not self.api_key:
            return self._get_simulated_weather(lat, lon)

        try:
            url = f"https://api.openweathermap.org/data/2.5/weather"
            params = {
                "lat": lat,
                "lon": lon,
                "appid": self.api_key,
                "units": "metric"
            }
            resp = requests.get(url, params=params, timeout=6)
            if resp.status_code == 200:
                data = resp.json()
                weather_info = data.get("weather", [{}])[0]
                main_info = data.get("main", {})
                wind_info = data.get("wind", {})
                rain_info = data.get("rain", {})
                
                rainfall_1h = rain_info.get("1h", 0.0)
                rainfall_3h = rain_info.get("3h", 0.0)
                rain_rate = rainfall_1h if rainfall_1h > 0 else (rainfall_3h / 3.0)
                
                condition_main = weather_info.get("main", "Clear")
                condition_desc = weather_info.get("description", "clear sky").title()
                
                # Compute terrain weather risk modifier
                hazard_level, hazard_score = self._compute_hazard_rating(condition_main, rain_rate, wind_info.get("speed", 0))

                parsed = {
                    "source": "OpenWeatherMap Live Telemetry",
                    "is_live": True,
                    "location_name": data.get("name", "NER Region"),
                    "latitude": lat,
                    "longitude": lon,
                    "condition": condition_main,
                    "description": condition_desc,
                    "icon": weather_info.get("icon", "01d"),
                    "temperature_c": round(main_info.get("temp", 22.0), 1),
                    "feels_like_c": round(main_info.get("feels_like", 22.0), 1),
                    "humidity_percent": main_info.get("humidity", 65),
                    "pressure_hpa": main_info.get("pressure", 1012),
                    "wind_speed_kmh": round((wind_info.get("speed", 0) * 3.6), 1),
                    "rainfall_1h_mm": round(rain_rate, 2),
                    "hazard_level": hazard_level,
                    "hazard_score": hazard_score,
                    "alert_summary": f"{condition_desc} | Rain: {round(rain_rate, 1)} mm/hr | Wind: {round((wind_info.get('speed', 0) * 3.6), 1)} km/h"
                }

                self._cache[key] = {"data": parsed, "timestamp": now}
                return parsed
            else:
                logger.warning(f"OpenWeatherMap returned {resp.status_code}: {resp.text}")
                return self._get_simulated_weather(lat, lon)
        except Exception as e:
            logger.error(f"Failed to fetch live weather: {e}")
            return self._get_simulated_weather(lat, lon)

    def get_regional_weather(self) -> List[Dict[str, Any]]:
        """
        Fetches live weather reports across all 9 major North Eastern strategic transport centers.
        """
        results = []
        for center in NER_REGIONAL_CENTERS:
            weather = self.get_live_weather(center["lat"], center["lon"])
            weather_report = {
                **center,
                **weather
            }
            results.append(weather_report)
        return results

    def _compute_hazard_rating(self, condition: str, rainfall_rate: float, wind_mps: float) -> Tuple[str, float]:
        cond_lower = condition.lower()
        if "thunderstorm" in cond_lower or rainfall_rate > 20.0 or wind_mps > 15.0:
            return "Critical", 0.85
        elif "rain" in cond_lower or rainfall_rate > 5.0 or wind_mps > 10.0:
            return "High", 0.60
        elif "drizzle" in cond_lower or rainfall_rate > 0.5 or "mist" in cond_lower or "fog" in cond_lower:
            return "Medium", 0.35
        elif "cloud" in cond_lower:
            return "Low", 0.15
        return "Minimal", 0.05

    def _get_simulated_weather(self, lat: float, lon: float) -> Dict[str, Any]:
        return {
            "source": "Simulated Regional Fallback",
            "is_live": False,
            "location_name": "NER Hill Corridor",
            "latitude": lat,
            "longitude": lon,
            "condition": "Rain",
            "description": "Scattered Mountain Rain",
            "icon": "10d",
            "temperature_c": 21.5,
            "feels_like_c": 22.0,
            "humidity_percent": 88,
            "pressure_hpa": 1010,
            "wind_speed_kmh": 14.5,
            "rainfall_1h_mm": 4.2,
            "hazard_level": "Medium",
            "hazard_score": 0.40,
            "alert_summary": "Scattered Mountain Rain | Rain: 4.2 mm/hr | Wind: 14.5 km/h"
        }

weather_service = WeatherService()
