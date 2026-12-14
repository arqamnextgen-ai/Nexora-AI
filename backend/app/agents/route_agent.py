from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.services.routing_engine import routing_engine

class RouteAgent:
    """
    Agent 4 — Route Agent
    Calculates dynamic primary & alternate bypass corridors.
    Evaluates routes beyond shortest distance, considering risk score and road blockages.
    """
    def evaluate_routes(self, db: Session, origin_node_id: int, destination_node_id: int, cargo_type: str) -> Dict[str, Any]:
        plan = routing_engine.plan_route(
            db=db,
            origin_id=origin_node_id,
            destination_id=destination_node_id,
            cargo_type=cargo_type
        )

        primary = plan.get("primary_route")
        alternative = plan.get("alternative_route")

        recommendation = "Route A (Primary)"
        reason = "Primary route is open and exhibits lowest dynamic impedance."

        if primary and primary.get("average_risk", 0) > 0.60:
            if alternative:
                recommendation = "Route B (Alternative Bypass)"
                reason = f"Primary route has high risk ({primary['average_risk']:.2f}). Alternative route B is recommended to prevent disruption."
            else:
                recommendation = "Route A (Cautionary Escort)"
                reason = "No alternate corridor available. Proceed on primary corridor with extreme caution and speed reduction."

        return {
            "recommended_route_label": recommendation,
            "recommendation_reason": reason,
            "primary_route": primary,
            "alternative_route": alternative
        }

route_agent = RouteAgent()
