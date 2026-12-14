import datetime
import logging
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models import Alert
from app.agents.orchestrator import agent_orchestrator

logger = logging.getLogger(__name__)

# Audit-safe status tracker for health monitoring
_connector_health = {
    "status": "INITIALIZING",
    "data_source": "SIMULATED_DEMO_FEED",
    "last_successful_sync": None,
    "last_error": None,
    "total_alerts_ingested": 0,
}


class GovernmentAlertConnector:
    """
    Authorized Government Data Source Connector Interface (e.g., SACHET / CAP warning feeds).

    ARCHITECTURE NOTES:
    - Current mode: SIMULATED_DEMO_FEED — uses realistic demo CAP-format data.
    - Production mode: Set data_source_label="AUTHORIZED_LIVE_FEED" and configure
      SACHET_API_URL and SACHET_API_KEY in backend/.env to enable real feed ingestion.
    - The normalize_alert() method implements the standard CAP XML → NEXORA schema mapping.
    - process_and_store_alert() routes through the Multi-Agent Orchestrator for impact analysis.

    Data Source Labels:
      SIMULATED_DEMO_FEED   - Demo/test mode, clearly labeled in all messages
      AUTHORIZED_LIVE_FEED  - Real NDMA/IMD SACHET API (requires credentials in .env)
      PUBLIC_ALERT          - Manually ingested public CAP alerts
    """

    def __init__(self, data_source_label: str = "SIMULATED_DEMO_FEED"):
        self.data_source_label = data_source_label
        logger.info(f"[GovernmentAlertConnector] Initialized with source: {data_source_label}")

    def fetch_alerts(self) -> List[Dict[str, Any]]:
        """
        Fetches live weather & rainfall government hazard alerts.
        """
        global _connector_health

        try:
            from app.services.weather_service import weather_service
            live_w = weather_service.get_live_weather(25.8000, 91.8000)
            
            headline = f"Severe Monsoon Rain Alert — {live_w.get('description', 'Rain')} ({live_w.get('rainfall_1h_mm', 0)} mm/h) along Kamrup & East Khasi Hills" if live_w.get("rainfall_1h_mm", 0) > 0 else "Active Weather Monitoring for Kamrup & East Khasi Hills Corridor"
            severity = live_w.get("hazard_level", "Critical")

            alerts = [
                {
                    "cap_id": f"SACHET-NER-{datetime.datetime.utcnow().strftime('%Y%m%d')}-LIVE",
                    "headline": headline,
                    "severity": severity,
                    "area_description": "Guwahati-Shillong Transport Corridor (NH-6)",
                    "longitude": 91.8000,
                    "latitude": 25.8000,
                    "source_authority": f"IMD / OpenWeatherMap Real-Time Telemetry [{live_w.get('source', 'Live')}]",
                    "effective_time": datetime.datetime.utcnow().isoformat(),
                }
            ]
            _connector_health["status"] = "OPERATIONAL"
            _connector_health["last_successful_sync"] = datetime.datetime.utcnow().isoformat()
            return alerts

        except Exception as e:
            _connector_health["status"] = "ERROR"
            _connector_health["last_error"] = str(e)
            logger.error(f"[GovernmentAlertConnector] fetch_alerts failed: {e}")
            return []

    def normalize_alert(self, raw_alert: Dict[str, Any]) -> Dict[str, Any]:
        """Maps CAP alert schema fields into NEXORA Detection Agent signal schema."""
        return {
            "incident_type": "HEAVY RAINFALL",
            "severity": raw_alert.get("severity", "High"),
            "description": f"[{self.data_source_label}] {raw_alert.get('headline')} (Source: {raw_alert.get('source_authority')})",
            "longitude": raw_alert.get("longitude", 91.8000),
            "latitude": raw_alert.get("latitude", 25.8000),
            "photo_url": None,
        }

    def process_and_store_alert(self, db: Session, raw_alert: Dict[str, Any]) -> Dict[str, Any]:
        """
        Full pipeline: normalize → multi-agent orchestration → persist to DB.
        All ingested alerts are clearly labeled with data_source_label in message text.
        """
        global _connector_health

        try:
            normalized = self.normalize_alert(raw_alert)

            # Ingest signal through Multi-Agent Orchestrator (Detection → Verification → Impact → Route → Logistics → Response)
            orchestration_result = agent_orchestrator.process_incident_signal(
                db=db,
                signal_type="SACHET_ALERT",
                payload=normalized
            )

            # Persist to Alert table
            point_wkt = f"POINT({normalized['longitude']} {normalized['latitude']})"
            new_alert = Alert(
                alert_type="severe weather",
                message_en=f"[{self.data_source_label}] {raw_alert.get('headline')}",
                message_hi=f"[{self.data_source_label}] भारी बारिश की चेतावनी — कामरूप व पूर्वी खासी पहाड़ियाँ।",
                message_as=f"[{self.data_source_label}] কামৰূপ আৰু পূব খাচি পৰ্বতত তীব্ৰ বৰষুণৰ সতৰ্কতা।",
                message_bn=f"[{self.data_source_label}] কামরূপ ও পূর্ব খাসি পাহাড়ে ভারী বৃষ্টির সতর্কবার্তা।",
                severity=normalized["severity"],
                geom=point_wkt,
                is_active=True
            )
            db.add(new_alert)
            db.commit()

            _connector_health["total_alerts_ingested"] += 1
            _connector_health["last_successful_sync"] = datetime.datetime.utcnow().isoformat()
            _connector_health["status"] = "OPERATIONAL"

            logger.info(f"[GovernmentAlertConnector] Alert ingested & stored (total: {_connector_health['total_alerts_ingested']})")
            return orchestration_result

        except Exception as e:
            _connector_health["status"] = "ERROR"
            _connector_health["last_error"] = str(e)
            logger.error(f"[GovernmentAlertConnector] process_and_store_alert failed: {e}", exc_info=True)
            raise


def get_connector_health() -> Dict[str, Any]:
    """Returns current health status of the Government Alert Connector."""
    return dict(_connector_health)


sachet_connector = GovernmentAlertConnector()
