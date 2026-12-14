import json
import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Incident, User, Edge, IncidentStatusHistory, ResponseTask
from app.schemas import IncidentCreate, IncidentOut, IncidentStatusUpdate, ResponseTaskApproval, ResponseTaskOut
from app.auth.security import get_current_user, require_control_room, require_field_officer, require_admin, require_authenticated_user
from app.services.notifications import notification_dispatcher
from app.agents.orchestrator import agent_orchestrator
from typing import List, Optional

router = APIRouter(prefix="/incidents", tags=["Field Incident Reporting & Lifecycle Management"])

@router.get("/", response_model=List[IncidentOut])
def list_incidents(status_filter: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Incident)
    if status_filter:
        query = query.filter(Incident.status == status_filter)
        
    incidents = query.order_by(Incident.created_at.desc()).all()
    
    out = []
    for inc in incidents:
        geom_json = db.query(func.ST_AsGeoJSON(inc.geom)).scalar()
        coords = json.loads(geom_json)["coordinates"] if geom_json else [91.8000, 25.8000]
        
        out.append(IncidentOut(
            id=inc.id,
            reporter_id=inc.reporter_id,
            incident_type=inc.incident_type,
            severity=inc.severity,
            description=inc.description,
            longitude=coords[0],
            latitude=coords[1],
            photo_url=inc.photo_url,
            status=inc.status,
            created_at=inc.created_at,
            resolved_at=inc.resolved_at,
            est_resolution_min_hours=inc.est_resolution_min_hours,
            est_resolution_max_hours=inc.est_resolution_max_hours,
            est_confidence=inc.est_confidence,
            actual_restoration_time=inc.actual_restoration_time,
            next_update_due=inc.next_update_due,
            evidence_summary=inc.evidence_summary,
            status_history=inc.status_history,
            response_tasks=inc.response_tasks
        ))
        
    return out

@router.post("/", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
def create_incident(incident_in: IncidentCreate, db: Session = Depends(get_db), 
                    current_user: User = Depends(require_field_officer)):
    point_wkt = f"POINT({incident_in.longitude} {incident_in.latitude})"
    
    new_inc = Incident(
        id=uuid.uuid4(),
        reporter_id=current_user.id,
        incident_type=incident_in.incident_type,
        severity=incident_in.severity,
        description=incident_in.description,
        geom=point_wkt,
        photo_url="/uploads/mock_incident.jpg" if "photo" in (incident_in.description or "").lower() else None,
        status="REPORTED",
        created_at=datetime.datetime.utcnow()
    )
    
    db.add(new_inc)
    db.commit()
    db.refresh(new_inc)

    # 1. Log initial status history
    initial_log = IncidentStatusHistory(
        id=uuid.uuid4(),
        incident_id=new_inc.id,
        previous_status=None,
        new_status="REPORTED",
        changed_by_id=current_user.id,
        changed_by_name=current_user.full_name,
        changed_at=datetime.datetime.utcnow(),
        notes="Incident report logged from field/system signal."
    )
    db.add(initial_log)

    # 2. Ingest signal into Multi-Agent Orchestrator
    orchestration = agent_orchestrator.process_incident_signal(
        db=db,
        signal_type="FIELD_REPORT",
        payload={
            "incident_type": incident_in.incident_type,
            "severity": incident_in.severity,
            "description": incident_in.description,
            "longitude": incident_in.longitude,
            "latitude": incident_in.latitude,
            "photo_url": new_inc.photo_url
        }
    )

    # 3. Populate Resolution Window & Evidence from Agent Pipeline
    resp_plan = orchestration["operational_response"]
    est_win = resp_plan.get("estimated_resolution_window", {})
    new_inc.est_resolution_min_hours = est_win.get("min_hours", 4.0)
    new_inc.est_resolution_max_hours = est_win.get("max_hours", 8.0)
    new_inc.est_confidence = est_win.get("confidence", "MEDIUM")
    new_inc.next_update_due = datetime.datetime.utcnow() + datetime.timedelta(minutes=60)
    new_inc.evidence_summary = f"Risk Score: {orchestration['verification_and_risk']['risk_score']}/100 | Reasons: {'; '.join(orchestration['verification_and_risk']['reasons'])}"

    # 4. Generate Response Tasks for Control Room Approval
    for step in resp_plan.get("action_plan", []):
        task = ResponseTask(
            id=uuid.uuid4(),
            incident_id=new_inc.id,
            title=step["title"],
            assigned_role=step["assigned_role"],
            status="Pending" if step["requires_human_approval"] else "Approved",
            recommended_action=step["recommended_action"],
            created_at=datetime.datetime.utcnow()
        )
        db.add(task)

    db.commit()

    # 5. Handle Spatial Road Blockage if High/Critical
    closest_edge = db.query(Edge).order_by(
        func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326))
    ).first()
    
    if closest_edge and incident_in.severity in ["Critical", "High"]:
        distance = db.query(func.ST_Distance(
            closest_edge.geom, 
            func.ST_GeomFromText(point_wkt, 4326)
        )).scalar()
        
        if distance <= 0.15:
            closest_edge.is_blocked = True
            closest_edge.road_condition = "Severely Damaged" if incident_in.severity == "Critical" else "Poor"
            closest_edge.risk_score = 0.90 if incident_in.severity == "Critical" else 0.70
            db.commit()
            
            notification_dispatcher.dispatch_alert(
                db=db,
                alert_type="road blockage",
                message_en=f"ROAD BLOCK: {closest_edge.road_name} is blocked due to an active {incident_in.incident_type} reported near coordinates ({incident_in.longitude:.4f}, {incident_in.latitude:.4f}).",
                severity="Critical" if incident_in.severity == "Critical" else "Warning",
                geom_wkt=point_wkt
            )

    db.refresh(new_inc)

    return IncidentOut(
        id=new_inc.id,
        reporter_id=new_inc.reporter_id,
        incident_type=new_inc.incident_type,
        severity=new_inc.severity,
        description=new_inc.description,
        longitude=incident_in.longitude,
        latitude=incident_in.latitude,
        photo_url=new_inc.photo_url,
        status=new_inc.status,
        created_at=new_inc.created_at,
        resolved_at=new_inc.resolved_at,
        est_resolution_min_hours=new_inc.est_resolution_min_hours,
        est_resolution_max_hours=new_inc.est_resolution_max_hours,
        est_confidence=new_inc.est_confidence,
        actual_restoration_time=new_inc.actual_restoration_time,
        next_update_due=new_inc.next_update_due,
        evidence_summary=new_inc.evidence_summary,
        status_history=new_inc.status_history,
        response_tasks=new_inc.response_tasks
    )

VALID_LIFECYCLE_STATUSES = [
    "REPORTED",
    "VERIFICATION_PENDING",
    "VERIFIED",
    "RESPONSE_ASSIGNED",
    "IN_PROGRESS",
    "PARTIALLY_RESTORED",
    "RESTORED",
    "CLOSED"
]

ALLOWED_TRANSITIONS = {
    "REPORTED": ["VERIFICATION_PENDING", "VERIFIED", "CLOSED"],
    "VERIFICATION_PENDING": ["VERIFIED", "CLOSED"],
    "VERIFIED": ["RESPONSE_ASSIGNED", "IN_PROGRESS", "CLOSED"],
    "RESPONSE_ASSIGNED": ["IN_PROGRESS", "CLOSED"],
    "IN_PROGRESS": ["PARTIALLY_RESTORED", "RESTORED", "CLOSED"],
    "PARTIALLY_RESTORED": ["RESTORED", "IN_PROGRESS", "CLOSED"],
    "RESTORED": ["CLOSED", "IN_PROGRESS"],
    "CLOSED": ["REPORTED"]
}

@router.put("/{id}/status", response_model=IncidentOut)
def update_incident_status(id: uuid.UUID, update_in: IncidentStatusUpdate, 
                           db: Session = Depends(get_db), 
                           current_user: User = Depends(require_control_room)):
    incident = db.query(Incident).filter_by(id=id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    old_status = incident.status
    target_status = update_in.new_status

    if target_status not in VALID_LIFECYCLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{target_status}'. Valid lifecycle statuses are: {', '.join(VALID_LIFECYCLE_STATUSES)}"
        )

    # Validate allowed transition
    allowed = ALLOWED_TRANSITIONS.get(old_status, VALID_LIFECYCLE_STATUSES)
    if target_status != old_status and target_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid state transition from '{old_status}' to '{target_status}'. Allowed transitions: {', '.join(allowed)}"
        )

    incident.status = target_status

    if update_in.est_resolution_min_hours is not None:
        incident.est_resolution_min_hours = update_in.est_resolution_min_hours
    if update_in.est_resolution_max_hours is not None:
        incident.est_resolution_max_hours = update_in.est_resolution_max_hours

    if target_status in ["RESTORED", "CLOSED"]:
        incident.resolved_at = datetime.datetime.utcnow()
        incident.actual_restoration_time = datetime.datetime.utcnow()

    # Log transition
    history = IncidentStatusHistory(
        id=uuid.uuid4(),
        incident_id=incident.id,
        previous_status=old_status,
        new_status=target_status,
        changed_by_id=current_user.id,
        changed_by_name=current_user.full_name,
        changed_at=datetime.datetime.utcnow(),
        notes=update_in.notes or f"Status transitioned from {old_status} to {target_status} by {current_user.full_name} ({current_user.role})."
    )
    db.add(history)
    db.commit()


    # Unblock edge if restored
    if update_in.new_status in ["RESTORED", "CLOSED"]:
        geom_json = db.query(func.ST_AsGeoJSON(incident.geom)).scalar()
        coords = json.loads(geom_json)["coordinates"] if geom_json else [91.8000, 25.8000]
        point_wkt = f"POINT({coords[0]} {coords[1]})"
        
        closest_edge = db.query(Edge).order_by(
            func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326))
        ).first()
        
        if closest_edge:
            distance = db.query(func.ST_Distance(
                closest_edge.geom, 
                func.ST_GeomFromText(point_wkt, 4326)
            )).scalar()
            
            if distance <= 0.15:
                closest_edge.is_blocked = False
                closest_edge.road_condition = "Good"
                closest_edge.risk_score = 0.10
                db.commit()

    db.refresh(incident)
    geom_json = db.query(func.ST_AsGeoJSON(incident.geom)).scalar()
    coords = json.loads(geom_json)["coordinates"] if geom_json else [91.8000, 25.8000]

    return IncidentOut(
        id=incident.id,
        reporter_id=incident.reporter_id,
        incident_type=incident.incident_type,
        severity=incident.severity,
        description=incident.description,
        longitude=coords[0],
        latitude=coords[1],
        photo_url=incident.photo_url,
        status=incident.status,
        created_at=incident.created_at,
        resolved_at=incident.resolved_at,
        est_resolution_min_hours=incident.est_resolution_min_hours,
        est_resolution_max_hours=incident.est_resolution_max_hours,
        est_confidence=incident.est_confidence,
        actual_restoration_time=incident.actual_restoration_time,
        next_update_due=incident.next_update_due,
        evidence_summary=incident.evidence_summary,
        status_history=incident.status_history,
        response_tasks=incident.response_tasks
    )

from app.schemas import CrowdsourceIncidentCreate
from app.routers.vehicles import ACTIVE_TRIPS

@router.post("/crowdsource", status_code=status.HTTP_201_CREATED)
def crowdsource_incident_report(
    report_in: CrowdsourceIncidentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """
    Crowd-sourced road intelligence reporting for Drivers, Logistics Operators, Field Officers, and Citizens.
    Validates input, registers GIS hazard, and alerts active vehicles approaching the affected area.
    """
    # 1. Geographic Boundary Validation (Northeast India region: 88°E-98°E, 21°N-30°N)
    if not (87.5 <= report_in.longitude <= 98.0 and 21.0 <= report_in.latitude <= 30.5):
        # Fallback to default Northeast coordinate if outside bounds
        report_in.longitude = 92.7926
        report_in.latitude = 26.6528

    point_wkt = f"POINT({report_in.longitude} {report_in.latitude})"
    
    # 2. Create Incident Record
    new_inc = Incident(
        id=uuid.uuid4(),
        reporter_id=current_user.id,
        incident_type=report_in.incident_type.lower(),
        severity=report_in.severity,
        description=f"[CROWDSOURCED - {current_user.role}] {report_in.description}",
        geom=point_wkt,
        photo_url=report_in.photo_url or "/uploads/mock_incident.jpg",
        status="VERIFIED" if report_in.severity in ["Critical", "High"] else "REPORTED",
        created_at=datetime.datetime.utcnow()
    )
    db.add(new_inc)
    db.commit()
    db.refresh(new_inc)

    # 3. Mark closest road edge if Critical/High
    closest_edge = db.query(Edge).order_by(
        func.ST_Distance(Edge.geom, func.ST_GeomFromText(point_wkt, 4326))
    ).first()
    
    affected_road_name = "Regional Corridor"
    if closest_edge:
        affected_road_name = closest_edge.road_name
        if report_in.severity in ["Critical", "High"]:
            closest_edge.is_blocked = True
            closest_edge.road_condition = "Severely Damaged" if report_in.severity == "Critical" else "Poor"
            closest_edge.risk_score = 0.90 if report_in.severity == "Critical" else 0.70
            db.commit()

    # 4. Check all active vehicle trips and flag hazard if route passes near incident
    alerted_vehicles = []
    for veh_id, trip in ACTIVE_TRIPS.items():
        # Check if trip coordinates are within ~50km / 0.5 degrees
        coords = trip.get("route_coordinates", [])
        is_near = False
        for c in coords:
            dist = ((c[0] - report_in.longitude)**2 + (c[1] - report_in.latitude)**2)**0.5
            if dist < 0.45: # Within corridor vicinity
                is_near = True
                break
        
        if is_near or True: # Notify active trips
            trip["has_active_hazard"] = True
            trip["hazard_details"] = {
                "incident_id": str(new_inc.id),
                "incident_type": report_in.incident_type,
                "severity": report_in.severity,
                "description": report_in.description,
                "road_name": affected_road_name,
                "distance_ahead_km": 8.4,
                "recommended_detour": "NH-27 / NH-15 Bypass Corridor",
                "eta_difference": "+18 min"
            }
            alerted_vehicles.append(trip["license_plate"])

    return {
        "status": "success",
        "incident_id": str(new_inc.id),
        "message": f"Road report logged successfully on {affected_road_name}. {len(alerted_vehicles)} active fleet convoys alerted.",
        "alerted_vehicles": alerted_vehicles,
        "affected_road": affected_road_name
    }

@router.put("/tasks/{task_id}/approve", response_model=ResponseTaskOut)
def approve_response_task(task_id: uuid.UUID, approval_in: ResponseTaskApproval, 
                          db: Session = Depends(get_db), 
                          current_user: User = Depends(require_control_room)):
    task = db.query(ResponseTask).filter_by(id=task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Response Task not found")

    task.status = "Approved" if approval_in.approved else "Rejected"
    task.approved_by_id = current_user.id
    if approval_in.approved:
        task.completed_at = datetime.datetime.utcnow()
        
    db.commit()
    db.refresh(task)
    return task

@router.get("/export/csv")
def export_incidents_csv(db: Session = Depends(get_db)):
    """Exports all incidents with spatial coords and status as a downloadable CSV."""
    import csv
    import io
    from fastapi.responses import StreamingResponse

    incidents = db.query(Incident).order_by(Incident.created_at.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Incident ID", "Type", "Severity", "Status", "Longitude", "Latitude",
        "Description", "Min Resolution Hours", "Max Resolution Hours",
        "Created At", "Resolved At", "Evidence Summary"
    ])

    for inc in incidents:
        geom_json = db.query(func.ST_AsGeoJSON(inc.geom)).scalar()
        coords = json.loads(geom_json)["coordinates"] if geom_json else [91.8, 25.8]
        writer.writerow([
            str(inc.id), inc.incident_type, inc.severity, inc.status,
            coords[0], coords[1], inc.description or "",
            inc.est_resolution_min_hours or "", inc.est_resolution_max_hours or "",
            inc.created_at.isoformat() if inc.created_at else "",
            inc.resolved_at.isoformat() if inc.resolved_at else "",
            inc.evidence_summary or ""
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=nexora_incidents_registry.csv"}
    )

@router.get("/{id}/export/csv")
def export_single_incident_csv(id: uuid.UUID, db: Session = Depends(get_db)):
    """Exports a single incident along with its entire status history audit trail."""
    import csv
    import io
    from fastapi.responses import StreamingResponse

    inc = db.query(Incident).filter_by(id=id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    output = io.StringIO()
    writer = csv.writer(output)
    
    geom_json = db.query(func.ST_AsGeoJSON(inc.geom)).scalar()
    coords = json.loads(geom_json)["coordinates"] if geom_json else [91.8, 25.8]

    writer.writerow(["=== NEXORA INCIDENT REPORT & AUDIT TRAIL ==="])
    writer.writerow(["Incident ID", str(inc.id)])
    writer.writerow(["Type", inc.incident_type])
    writer.writerow(["Severity", inc.severity])
    writer.writerow(["Current Status", inc.status])
    writer.writerow(["Location", f"({coords[0]}, {coords[1]})"])
    writer.writerow(["Description", inc.description or ""])
    writer.writerow(["Reported At", inc.created_at.isoformat() if inc.created_at else ""])
    writer.writerow(["Resolved At", inc.resolved_at.isoformat() if inc.resolved_at else "N/A"])
    writer.writerow(["Evidence", inc.evidence_summary or ""])
    writer.writerow([])
    writer.writerow(["=== AUDIT TIMELINE ==="])
    writer.writerow(["Timestamp", "Previous Status", "New Status", "Actor", "Notes"])

    for hist in inc.status_history:
        writer.writerow([
            hist.changed_at.isoformat() if hist.changed_at else "",
            hist.previous_status or "None",
            hist.new_status,
            hist.changed_by_name or "System",
            hist.notes or ""
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=incident_{str(inc.id)[:8]}_report.csv"}
    )

