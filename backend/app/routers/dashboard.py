import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import User, Vehicle, Edge, Incident, Shipment, Alert, District, CitizenReport
from app.schemas import (
    DashboardStats, DistrictConnectivity, AlertOut,
    AdminDashboardStats, FieldDashboardStats, LogisticsDashboardStats
)
from app.auth.security import require_authenticated_user, require_admin, require_control_room, require_field_officer, require_logistics_operator
from typing import List

router = APIRouter(prefix="/dashboard", tags=["Dashboard Control Center"])

# ─── Helper ────────────────────────────────────────────────────────────────────

def extract_alert_out(alert, db: Session) -> AlertOut:
    lng, lat = None, None
    if alert.geom:
        geom_json_str = db.query(func.ST_AsGeoJSON(alert.geom)).scalar()
        if geom_json_str:
            coords = _json_coords(geom_json_str)
            if coords:
                lng, lat = coords
    return AlertOut(
        id=alert.id,
        alert_type=alert.alert_type,
        message_en=alert.message_en,
        message_hi=alert.message_hi,
        message_as=alert.message_as,
        message_bn=alert.message_bn,
        message_mn=alert.message_mn,
        severity=alert.severity,
        longitude=lng,
        latitude=lat,
        is_active=alert.is_active,
        created_at=alert.created_at
    )

def _json_coords(geom_json_str: str):
    try:
        data = json.loads(geom_json_str)
        return data["coordinates"]
    except Exception:
        return None

def recent_alerts(db: Session, limit: int = 5) -> List[AlertOut]:
    alerts = db.query(Alert).filter(Alert.is_active == True)\
                .order_by(Alert.created_at.desc()).limit(limit).all()
    return [extract_alert_out(a, db) for a in alerts]


# ─── General Dashboard (Control Room / default) ─────────────────────────────

@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    current_user: User = Depends(require_authenticated_user),
    db: Session = Depends(get_db)
):
    """Authenticated general dashboard stats (used by Control Room and as fallback)."""
    active_vehicles = db.query(Vehicle).filter(Vehicle.status.in_(["EnRoute", "Delayed"])).count()
    accessible_routes = db.query(Edge).filter(Edge.is_blocked == False).count()
    blocked_routes = db.query(Edge).filter(Edge.is_blocked == True).count()
    active_incidents = db.query(Incident).filter(Incident.status.in_([
        "REPORTED", "VERIFICATION_PENDING", "VERIFIED",
        "RESPONSE_ASSIGNED", "IN_PROGRESS", "PARTIALLY_RESTORED"
    ])).count()
    delayed_shipments = db.query(Shipment).filter(Shipment.status == "Delayed").count()

    return DashboardStats(
        active_vehicles_count=active_vehicles,
        accessible_routes_count=accessible_routes,
        blocked_routes_count=blocked_routes,
        active_incidents_count=active_incidents,
        delayed_shipments_count=delayed_shipments,
        recent_alerts=recent_alerts(db)
    )


# ─── Admin Dashboard Stats ───────────────────────────────────────────────────

@router.get("/admin-stats", response_model=AdminDashboardStats)
def get_admin_stats(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: system-level KPIs including user counts, citizen reports."""
    all_users = db.query(User).all()
    total_users = len(all_users)
    users_by_role: dict = {}
    for u in all_users:
        users_by_role[u.role] = users_by_role.get(u.role, 0) + 1

    active_incidents = db.query(Incident).filter(Incident.status.in_([
        "REPORTED", "VERIFICATION_PENDING", "VERIFIED",
        "RESPONSE_ASSIGNED", "IN_PROGRESS", "PARTIALLY_RESTORED"
    ])).count()
    active_alerts = db.query(Alert).filter(Alert.is_active == True).count()
    blocked_routes = db.query(Edge).filter(Edge.is_blocked == True).count()
    active_vehicles = db.query(Vehicle).filter(Vehicle.status.in_(["EnRoute", "Delayed"])).count()
    delayed_shipments = db.query(Shipment).filter(Shipment.status == "Delayed").count()
    pending_citizen_reports = db.query(CitizenReport).filter(
        CitizenReport.status.in_(["SUBMITTED", "UNDER_REVIEW"])
    ).count()

    return AdminDashboardStats(
        total_users=total_users,
        users_by_role=users_by_role,
        active_incidents_count=active_incidents,
        active_alerts_count=active_alerts,
        blocked_routes_count=blocked_routes,
        active_vehicles_count=active_vehicles,
        delayed_shipments_count=delayed_shipments,
        pending_citizen_reports=pending_citizen_reports,
        recent_alerts=recent_alerts(db, limit=8)
    )


# ─── Field Officer Dashboard Stats ──────────────────────────────────────────

@router.get("/field-stats", response_model=FieldDashboardStats)
def get_field_stats(
    current_user: User = Depends(require_field_officer),
    db: Session = Depends(get_db)
):
    """Field Officer stats — own incidents and assigned tasks."""
    from app.models import ResponseTask
    my_incidents = db.query(Incident)\
        .filter(Incident.reporter_id == current_user.id).count()
    my_tasks = db.query(ResponseTask)\
        .filter(
            ResponseTask.assigned_role == "Field Officer",
            ResponseTask.status.in_(["Pending", "Approved", "In Progress"])
        ).count()

    return FieldDashboardStats(
        my_incidents_count=my_incidents,
        my_pending_tasks=my_tasks,
        recent_alerts=recent_alerts(db, limit=5)
    )


# ─── Logistics Dashboard Stats ───────────────────────────────────────────────

@router.get("/logistics-stats", response_model=LogisticsDashboardStats)
def get_logistics_stats(
    current_user: User = Depends(require_logistics_operator),
    db: Session = Depends(get_db)
):
    """Logistics Operator stats — shipments, fleet, routes."""
    active_shipments = db.query(Shipment).filter(
        Shipment.status.in_(["Pending", "In Transit"])
    ).count()
    critical_shipments = db.query(Shipment).filter(
        Shipment.cargo_type == "medicines",
        Shipment.status.in_(["Pending", "In Transit", "Delayed"])
    ).count()
    delayed = db.query(Shipment).filter(Shipment.status == "Delayed").count()
    idle_vehicles = db.query(Vehicle).filter(Vehicle.status == "Idle").count()
    en_route_vehicles = db.query(Vehicle).filter(Vehicle.status.in_(["EnRoute", "Delayed"])).count()
    blocked_routes = db.query(Edge).filter(Edge.is_blocked == True).count()

    return LogisticsDashboardStats(
        active_shipments_count=active_shipments,
        critical_shipments_count=critical_shipments,
        delayed_shipments_count=delayed,
        idle_vehicles_count=idle_vehicles,
        en_route_vehicles_count=en_route_vehicles,
        blocked_routes_count=blocked_routes,
        recent_alerts=recent_alerts(db, limit=4)
    )


# ─── District Connectivity ───────────────────────────────────────────────────

@router.get("/connectivity", response_model=List[DistrictConnectivity])
def get_district_connectivity(
    current_user: User = Depends(require_authenticated_user),
    db: Session = Depends(get_db)
):
    districts = db.query(District).order_by(District.connectivity_score.asc()).all()
    return [
        DistrictConnectivity(
            id=d.id,
            name=d.name,
            state=d.state,
            connectivity_score=round(d.connectivity_score, 1)
        )
        for d in districts
    ]
