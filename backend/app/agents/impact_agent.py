import json
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Edge, Vehicle, Shipment, District

class ImpactAgent:
    """
    Agent 3 — Impact Agent
    Determines affected roads, districts, nearby vehicles, active shipments,
    essential commodities at risk, and projected delivery delays.
    """
    def assess_impact(self, db: Session, risk_out: Dict[str, Any], lng: float, lat: float) -> Dict[str, Any]:
        point_wkt = f"POINT({lng} {lat})"

        # 1. Affected Roads (edges within ~20km)
        affected_edges = db.query(Edge).filter(
            func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326)) <= 0.20
        ).all()
        affected_road_names = list(set([e.road_name for e in affected_edges]))

        # 2. Affected Districts
        affected_districts = db.query(District).filter(
            func.ST_Contains(District.geom, func.ST_GeomFromText(point_wkt, 4326))
        ).all()
        district_names = [d.name for d in affected_districts] if affected_districts else ["Kamrup / Tawang Corridor"]

        # 3. Nearby Vehicles in transit
        all_vehicles = db.query(Vehicle).filter(Vehicle.status.in_(["EnRoute", "Delayed"])).all()
        affected_vehicles = []
        for veh in all_vehicles:
            if veh.current_geom:
                v_geom_json = db.query(func.ST_AsGeoJSON(veh.current_geom)).scalar()
                if v_geom_json:
                    v_coords = json.loads(v_geom_json)["coordinates"]
                    dist = ((v_coords[0] - lng)**2 + (v_coords[1] - lat)**2)**0.5
                    if dist <= 0.35:  # ~35km proximity
                        affected_vehicles.append({
                            "vehicle_id": str(veh.id),
                            "license_plate": veh.license_plate,
                            "operator_name": veh.operator_name,
                            "status": veh.status
                        })

        # 4. Affected Shipments & Essential Commodities
        active_shipments = db.query(Shipment).filter(Shipment.status.in_(["In Transit", "Delayed"])).all()
        affected_shipments = []
        commodity_breakdown = {"medicines": 0, "food": 0, "construction": 0, "other": 0}

        for ship in active_shipments:
            c_type = ship.cargo_type.lower()
            if "med" in c_type:
                commodity_breakdown["medicines"] += 1
            elif "food" in c_type or "agri" in c_type:
                commodity_breakdown["food"] += 1
            elif "const" in c_type:
                commodity_breakdown["construction"] += 1
            else:
                commodity_breakdown["other"] += 1

            affected_shipments.append({
                "shipment_id": str(ship.id),
                "cargo_type": ship.cargo_type,
                "quantity_kg": ship.quantity_kg,
                "status": ship.status,
                "delay_minutes": ship.delay_minutes
            })

        return {
            "affected_roads_count": len(affected_road_names),
            "affected_roads": affected_road_names,
            "affected_districts": district_names,
            "affected_vehicles_count": len(affected_vehicles),
            "affected_vehicles": affected_vehicles,
            "affected_shipments_count": len(affected_shipments),
            "affected_shipments": affected_shipments,
            "essential_commodities_at_risk": commodity_breakdown,
            "critical_medicine_shipments_at_risk": commodity_breakdown["medicines"]
        }

impact_agent = ImpactAgent()
