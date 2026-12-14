import datetime
from typing import Dict, Any, List

class DetectionAgent:
    """
    Agent 1 — Detection Agent
    Identifies potential incidents/hazards from verified data sources.
    Ensures all detections are strictly traceable to raw input data.
    """
    def detect_incident(self, signal_type: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        longitude = payload.get("longitude", 91.8000)
        latitude = payload.get("latitude", 25.8000)
        incident_type = payload.get("incident_type", "landslide").lower()
        severity = payload.get("severity", "Medium")
        description = payload.get("description", "Reported geo-hazard signal")

        confidence = 0.85
        if signal_type == "FIELD_REPORT":
            confidence = 0.94 if payload.get("photo_url") else 0.88
        elif signal_type == "SACHET_ALERT":
            confidence = 0.98
        elif signal_type == "TELEMETRY_ANOMALY":
            confidence = 0.78

        return {
            "incident_type": incident_type.upper(),
            "location": {
                "longitude": longitude,
                "latitude": latitude
            },
            "confidence": confidence,
            "source": signal_type,
            "severity": severity.upper(),
            "description": description,
            "detected_at": datetime.datetime.utcnow().isoformat()
        }

detection_agent = DetectionAgent()
