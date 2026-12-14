from typing import Dict, Any, List

class LogisticsAgent:
    """
    Agent 5 — Logistics Agent
    Evaluates shipment priorities and recommends operational logistics interventions.
    Strictly enforces Cargo Urgency Hierarchy:
    - MEDICINES -> CRITICAL
    - FOOD / AGRI -> HIGH
    - CONSTRUCTION / OTHER -> NORMAL
    """
    def prioritize_logistics(self, impact_out: Dict[str, Any]) -> Dict[str, Any]:
        recommendations = []
        commodities = impact_out.get("essential_commodities_at_risk", {})

        med_count = commodities.get("medicines", 0)
        food_count = commodities.get("food", 0)
        const_count = commodities.get("construction", 0)

        if med_count > 0:
            recommendations.append({
                "priority_level": "CRITICAL",
                "cargo_type": "Medicines & Medical Supplies",
                "action": "Immediate reroute via lowest risk alternate corridor. Notify priority dispatch.",
                "requires_approval": True
            })

        if food_count > 0:
            recommendations.append({
                "priority_level": "HIGH",
                "cargo_type": "Perishable Food & Agri Produce",
                "action": "Schedule emergency cold-chain buffer at nearest regional hub or divert via secondary highway.",
                "requires_approval": True
            })

        if const_count > 0:
            recommendations.append({
                "priority_level": "NORMAL",
                "cargo_type": "Construction Materials",
                "action": "Hold dispatch at origin depot until corridor clearing is verified.",
                "requires_approval": False
            })

        if not recommendations:
            recommendations.append({
                "priority_level": "INFO",
                "cargo_type": "General Freight",
                "action": "Standard tracking and speed throttling active.",
                "requires_approval": False
            })

        return {
            "total_shipments_evaluated": impact_out.get("affected_shipments_count", 0),
            "priority_recommendations": recommendations
        }

logistics_agent = LogisticsAgent()
