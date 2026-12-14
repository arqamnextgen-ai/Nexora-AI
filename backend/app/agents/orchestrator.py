from typing import Dict, Any
from sqlalchemy.orm import Session

from app.agents.detection_agent import detection_agent
from app.agents.verification_agent import verification_agent
from app.agents.impact_agent import impact_agent
from app.agents.route_agent import route_agent
from app.agents.logistics_agent import logistics_agent
from app.agents.response_agent import response_agent

class AgentOrchestrator:
    """
    NEXORA Central Multi-Agent Orchestrator
    Coordinates controlled workflow:
    Detection -> Verification -> Risk Assessment -> Impact -> Routing -> Logistics Priority -> Operational Response Plan
    """
    def process_incident_signal(self, db: Session, signal_type: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        # 1. Agent 1: Detection
        detection_out = detection_agent.detect_incident(signal_type, payload)

        # 2. Agent 2: Verification & Risk
        verification_out = verification_agent.verify_and_assess_risk(db, detection_out)

        # 3. Agent 3: Disruption Impact Analysis
        lng = detection_out["location"]["longitude"]
        lat = detection_out["location"]["latitude"]
        impact_out = impact_agent.assess_impact(db, verification_out, lng, lat)

        # 4. Agent 4: Route Intelligence
        # Use default origin/destination (Guwahati to Tawang) for general incident impact routing evaluation
        route_out = route_agent.evaluate_routes(db, origin_node_id=1, destination_node_id=3, cargo_type="medicines")

        # 5. Agent 5: Logistics Priority
        logistics_out = logistics_agent.prioritize_logistics(impact_out)

        # 6. Agent 6: Response & Action Plan
        response_out = response_agent.generate_response_plan(detection_out, verification_out, impact_out, logistics_out)

        return {
            "orchestration_status": "SUCCESS",
            "detection": detection_out,
            "verification_and_risk": verification_out,
            "impact_assessment": impact_out,
            "route_recommendation": route_out,
            "logistics_priority": logistics_out,
            "operational_response": response_out
        }

agent_orchestrator = AgentOrchestrator()
