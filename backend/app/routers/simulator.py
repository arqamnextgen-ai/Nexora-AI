from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import User, Incident, Edge, IncidentStatusHistory, ResponseTask
from app.schemas import DisruptionSimulationRequest, DisruptionSimulationResponse
from app.agents.orchestrator import agent_orchestrator
from app.auth.security import require_control_room
from app.services.notifications import notification_dispatcher
import uuid
import datetime

router = APIRouter(prefix="/simulator", tags=["Disruption Impact Simulator"])

@router.post("/disruption", response_model=DisruptionSimulationResponse)
def simulate_disruption(request: DisruptionSimulationRequest, db: Session = Depends(get_db), current_user: User = Depends(require_control_room)):
    """
    Executes a real-time Disruption Impact Simulation on live DB/GIS data.
    Clearly tagged with SIMULATION metadata, non-destructive to production DB.
    """
    payload = {
        "incident_type": request.disruption_type,
        "severity": request.severity,
        "description": f"[SIMULATION] Simulated {request.disruption_type} event on {request.target_corridor_name}",
        "longitude": request.longitude or 91.8000,
        "latitude": request.latitude or 25.8000
    }

    # Run Multi-Agent Orchestration
    orchestration = agent_orchestrator.process_incident_signal(
        db=db,
        signal_type="SIMULATED_DISRUPTION",
        payload=payload
    )

    impact = orchestration["impact_assessment"]
    resp = orchestration["operational_response"]
    route_rec = orchestration.get("route_recommendation", {})
    primary_route = route_rec.get("primary_route") or {}
    alt_route = route_rec.get("alternative_route") or {}

    actions = [step["recommended_action"] for step in resp.get("action_plan", [])]

    # Before vs After metrics compilation
    before_metrics = {
        "route_name": "Primary Corridor (NH-13 Direct)",
        "distance_km": primary_route.get("total_distance_km", 310.0),
        "estimated_time_mins": primary_route.get("base_time_mins", 370),
        "delay_mins": 0,
        "average_risk_score": 0.12,
        "route_status": "CLEAR / NORMAL DISPATCH",
        "affected_shipments": 0,
        "medicine_shipments_delayed": 0
    }

    after_metrics = {
        "route_name": alt_route.get("reasons", ["Bypass Corridor via NH-27 / NH-15"])[0] if alt_route else "Detour Required",
        "distance_km": alt_route.get("total_distance_km", 385.5) if alt_route else primary_route.get("total_distance_km", 310.0) + 75.0,
        "estimated_time_mins": alt_route.get("estimated_time_mins", 490) if alt_route else primary_route.get("estimated_time_mins", 450),
        "delay_mins": (alt_route.get("estimated_time_mins", 490) - primary_route.get("base_time_mins", 370)) if alt_route else 120,
        "average_risk_score": round(orchestration["verification_and_risk"]["risk_score"] / 100.0, 2),
        "route_status": "BLOCKED — DETOUR ACTIVE",
        "affected_shipments": impact.get("affected_shipments_count", 0),
        "medicine_shipments_delayed": impact.get("critical_medicine_shipments_at_risk", 0)
    }

    return DisruptionSimulationResponse(
        simulation_label="SIMULATION",
        disruption_type=request.disruption_type,
        severity=request.severity,
        target_corridor_name=request.target_corridor_name,
        affected_roads_count=impact.get("affected_roads_count", 0),
        affected_roads=impact.get("affected_roads", []),
        affected_vehicles_count=impact.get("affected_vehicles_count", 0),
        critical_shipments_affected=impact.get("critical_medicine_shipments_at_risk", 0),
        districts_at_risk_count=len(impact.get("affected_districts", [])),
        districts_at_risk=impact.get("affected_districts", []),
        before_metrics=before_metrics,
        after_metrics=after_metrics,
        recommended_actions=actions,
        orchestration=orchestration
    )

@router.post("/apply")
def apply_simulation_to_live(request: DisruptionSimulationRequest, db: Session = Depends(get_db), current_user: User = Depends(require_control_room)):
    """
    Applies simulated disruption scenario into live operational production database.
    Explicitly authorized by Control Room Officer.
    """
    point_wkt = f"POINT({request.longitude or 91.8000} {request.latitude or 25.8000})"
    
    new_inc = Incident(
        id=uuid.uuid4(),
        reporter_id=current_user.id,
        incident_type=request.disruption_type.lower(),
        severity=request.severity,
        description=f"[SIMULATION APPLIED TO LIVE] {request.disruption_type} on {request.target_corridor_name}",
        geom=point_wkt,
        status="VERIFIED",
        created_at=datetime.datetime.utcnow(),
        evidence_summary=f"Disruption Simulation committed to live system by {current_user.full_name}"
    )
    db.add(new_inc)
    db.commit()

    # Log initial status
    history = IncidentStatusHistory(
        id=uuid.uuid4(),
        incident_id=new_inc.id,
        previous_status=None,
        new_status="VERIFIED",
        changed_by_id=current_user.id,
        changed_by_name=current_user.full_name,
        changed_at=datetime.datetime.utcnow(),
        notes=f"Simulated disruption committed to live operational command."
    )
    db.add(history)

    # Block nearest road
    closest_edge = db.query(Edge).order_by(
        func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326))
    ).first()

    if closest_edge:
        closest_edge.is_blocked = True
        closest_edge.road_condition = "Severely Damaged" if request.severity == "Critical" else "Poor"
        closest_edge.risk_score = 0.95
        
        # Broadcast alert
        notification_dispatcher.dispatch_alert(
            db=db,
            alert_type="road blockage",
            message_en=f"ROAD BLOCKAGE: {closest_edge.road_name} is blocked due to an active {request.disruption_type}.",
            severity="Critical" if request.severity == "Critical" else "Warning",
            geom_wkt=point_wkt
        )

    # Create response tasks
    task = ResponseTask(
        id=uuid.uuid4(),
        incident_id=new_inc.id,
        title=f"Clear Debris on {closest_edge.road_name if closest_edge else 'Corridor'}",
        assigned_role="Field Officer",
        status="Pending",
        recommended_action=f"Deploy heavy earthmoving equipment to clear {request.disruption_type} obstruction.",
        created_at=datetime.datetime.utcnow()
    )
    db.add(task)
    db.commit()

    return {
        "status": "success",
        "message": "Simulation applied to live system successfully. Live GIS and incident registries updated.",
        "incident_id": str(new_inc.id)
    }

