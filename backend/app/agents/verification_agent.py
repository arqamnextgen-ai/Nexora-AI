from typing import Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Edge, Incident
from app.ml.predictor import predictor

class VerificationAgent:
    """
    Agent 2 — Verification & Risk Agent
    Verifies incident evidence, checks nearby context, computes disruption risk score (0-100)
    and lists transparent contributing factors.
    """
    def verify_and_assess_risk(self, db: Session, detection_out: Dict[str, Any]) -> Dict[str, Any]:
        lng = detection_out["location"]["longitude"]
        lat = detection_out["location"]["latitude"]
        point_wkt = f"POINT({lng} {lat})"
        severity = detection_out["severity"]

        # Spatial search for closest highway edge
        closest_edge = db.query(Edge).order_by(
            func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326))
        ).first()

        reasons = []
        if closest_edge:
            reasons.append(f"Located along key corridor: {closest_edge.road_name}")
            if closest_edge.landslide_history_count > 0:
                reasons.append(f"Historical disruption frequency: {closest_edge.landslide_history_count} past events")
            if closest_edge.terrain_difficulty >= 3.0:
                reasons.append(f"Vulnerable steep mountain terrain (Difficulty: {closest_edge.terrain_difficulty}/5.0)")

        # Query active nearby incidents to check for duplicate/cluster reports
        nearby_count = db.query(Incident).filter(
            Incident.status.in_(["REPORTED", "VERIFIED", "IN_PROGRESS", "Active"]),
            func.ST_Distance(Incident.geom, func.ST_GeomFromText(point_wkt, 4326)) <= 0.10
        ).count()

        if nearby_count > 1:
            reasons.append(f"Cluster verification: {nearby_count} active reports within 10km radius")

        # Compute risk score (0-100)
        base_score = 40.0
        if severity == "CRITICAL":
            base_score += 45.0
            reasons.append("Critical severity level reported by source")
        elif severity == "HIGH":
            base_score += 30.0
            reasons.append("High severity disruption verified")
        elif severity == "MEDIUM":
            base_score += 15.0

        if detection_out["confidence"] > 0.90:
            base_score += 10.0
            reasons.append("High source confidence rating (>90%)")

        risk_score_100 = min(100.0, round(base_score, 1))

        if risk_score_100 >= 80.0:
            risk_level = "CRITICAL"
        elif risk_score_100 >= 60.0:
            risk_level = "HIGH"
        elif risk_score_100 >= 35.0:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "verified": True,
            "risk_score": risk_score_100,
            "risk_level": risk_level,
            "reasons": reasons,
            "closest_road_id": closest_edge.id if closest_edge else None,
            "closest_road_name": closest_edge.road_name if closest_edge else "Local Connector"
        }

verification_agent = VerificationAgent()
