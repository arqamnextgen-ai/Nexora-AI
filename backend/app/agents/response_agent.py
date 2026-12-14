from typing import Dict, Any, List

class ResponseAgent:
    """
    Agent 6 — Response Agent
    Transforms agent multi-disciplinary analysis into structured response action plans.
    Maintains Human-In-The-Loop paradigm: AI recommends, authorized human approves.
    """
    def generate_response_plan(self, detection: Dict[str, Any], risk: Dict[str, Any], 
                               impact: Dict[str, Any], logistics: Dict[str, Any]) -> Dict[str, Any]:
        severity = detection.get("severity", "MEDIUM")
        road_name = risk.get("closest_road_name", "Corridor")
        med_count = impact.get("essential_commodities_at_risk", {}).get("medicines", 0)

        action_plan = [
            {
                "step": 1,
                "title": f"Update Road Impedance for {road_name}",
                "assigned_role": "Control Room Officer",
                "recommended_action": f"Mark {road_name} as BLOCKED or HEAVILY RESTRICTED in spatial routing graph.",
                "requires_human_approval": True
            },
            {
                "step": 2,
                "title": "Broadcast Multilingual Alert",
                "assigned_role": "Control Room Officer",
                "recommended_action": f"Dispatch regional emergency advisory to logistics operators approaching {road_name}.",
                "requires_human_approval": False
            },
            {
                "step": 3,
                "title": "Reroute Medical Logistics Supplies",
                "assigned_role": "Logistics Operator",
                "recommended_action": f"Authorize immediate bypass rerouting for {med_count} medical supply shipments.",
                "requires_human_approval": True
            },
            {
                "step": 4,
                "title": "Assign Field Response Task",
                "assigned_role": "Field Officer",
                "recommended_action": "Dispatch local engineering inspection team for debris assessment & clearance window estimation.",
                "requires_human_approval": True
            }
        ]

        # Resolution Window Estimation based on severity and risk
        est_min_hours = 4.0
        est_max_hours = 8.0
        confidence = "MEDIUM"

        if severity == "CRITICAL":
            est_min_hours = 8.0
            est_max_hours = 16.0
            confidence = "HIGH"
        elif severity == "LOW":
            est_min_hours = 1.0
            est_max_hours = 3.0

        return {
            "incident_summary": f"{detection['incident_type']} at {road_name} (Risk: {risk['risk_score']}/100)",
            "estimated_resolution_window": {
                "min_hours": est_min_hours,
                "max_hours": est_max_hours,
                "confidence": confidence,
                "next_update_minutes": 60
            },
            "action_plan": action_plan
        }

response_agent = ResponseAgent()
