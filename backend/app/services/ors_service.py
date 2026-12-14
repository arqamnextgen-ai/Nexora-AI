import time
import logging
import requests
from typing import Dict, Any, List, Optional, Tuple
from config import settings

logger = logging.getLogger(__name__)

class OpenRouteService:
    """
    Commercial Road Routing, Turn-by-turn Navigation, and Isochrone Engine
    Powered by OpenRouteService (ORS).
    """
    def __init__(self):
        self.api_key = settings.OPENROUTESERVICE_API_KEY
        self.base_url = "https://api.openrouteservice.org/v2"
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._cache_ttl_seconds = 1800  # 30 min cache for common routes

    def _cache_key(self, coords: List[List[float]]) -> str:
        return "_".join([f"{round(c[0], 3)},{round(c[1], 3)}" for c in coords])

    def get_directions(
        self,
        coordinates: List[List[float]],
        profile: str = "driving-car",
        alternative_routes: bool = True
    ) -> Optional[Dict[str, Any]]:
        """
        Computes accurate road driving directions, turn-by-turn geometry, distance, and duration.
        coordinates: [[lon1, lat1], [lon2, lat2], ...]
        """
        if len(coordinates) < 2:
            return None

        cache_k = self._cache_key(coordinates) + f"_{profile}_{alternative_routes}"
        now = time.time()
        if cache_k in self._cache:
            entry = self._cache[cache_k]
            if (now - entry["timestamp"]) < self._cache_ttl_seconds:
                return entry["data"]

        if not self.api_key:
            logger.warning("[ORS] No API key configured.")
            return None

        try:
            url = f"{self.base_url}/directions/{profile}/geojson"
            headers = {
                "Authorization": self.api_key,
                "Content-Type": "application/json",
                "Accept": "application/json, application/geo+json"
            }
            body: Dict[str, Any] = {
                "coordinates": coordinates,
                "instructions": True,
                "elevation": False,
                "preference": "recommended"
            }
            if alternative_routes and len(coordinates) == 2:
                body["alternative_routes"] = {
                    "target_count": 2,
                    "weight_factor": 1.4,
                    "share_factor": 0.6
                }

            resp = requests.post(url, headers=headers, json=body, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                features = data.get("features", [])
                if not features:
                    return None

                parsed_routes = []
                for idx, feat in enumerate(features):
                    props = feat.get("properties", {})
                    summary = props.get("summary", {})
                    geometry = feat.get("geometry", {})
                    segments = props.get("segments", [{}])[0]
                    steps = segments.get("steps", [])

                    distance_km = round(summary.get("distance", 0.0) / 1000.0, 2)
                    duration_mins = int(round(summary.get("duration", 0.0) / 60.0))

                    parsed_routes.append({
                        "route_index": idx,
                        "is_primary": (idx == 0),
                        "distance_km": distance_km,
                        "duration_mins": duration_mins,
                        "coordinates": geometry.get("coordinates", []),
                        "steps": [
                            {
                                "instruction": s.get("instruction"),
                                "distance_m": round(s.get("distance", 0)),
                                "duration_s": round(s.get("duration", 0)),
                                "name": s.get("name", "Unnamed Road")
                            }
                            for s in steps[:15]  # Keep top key directions
                        ],
                        "source": "OpenRouteService Live Commercial Network"
                    })

                result = {
                    "routes": parsed_routes,
                    "primary": parsed_routes[0] if parsed_routes else None,
                    "alternative": parsed_routes[1] if len(parsed_routes) > 1 else None
                }

                self._cache[cache_k] = {"data": result, "timestamp": now}
                return result
            else:
                logger.warning(f"[ORS] API returned {resp.status_code}: {resp.text}")
                return None
        except Exception as e:
            logger.error(f"[ORS] Request failed: {e}")
            return None

    def get_matrix_durations(self, locations: List[List[float]]) -> Optional[Dict[str, Any]]:
        """
        Computes distance and duration matrix between multiple locations.
        """
        if not self.api_key or len(locations) < 2:
            return None
        try:
            url = f"{self.base_url}/matrix/driving-car"
            headers = {
                "Authorization": self.api_key,
                "Content-Type": "application/json"
            }
            body = {
                "locations": locations,
                "metrics": ["distance", "duration"]
            }
            resp = requests.post(url, headers=headers, json=body, timeout=10)
            if resp.status_code == 200:
                return resp.json()
            return None
        except Exception as e:
            logger.error(f"[ORS Matrix] Request failed: {e}")
            return None

ors_service = OpenRouteService()
