import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import CitizenReport, User
from app.schemas import CitizenReportCreate, CitizenReportOut, CitizenReportStatusUpdate
from app.auth.security import require_any_role, require_control_room, require_admin, get_current_user
from typing import List

router = APIRouter(prefix="/citizen-reports", tags=["Citizen Complaint System"])

REPORT_SEQUENCE_COUNTER_KEY = "citizen_report_counter"

def generate_complaint_ref(db: Session) -> str:
    """Generate a unique readable complaint reference like NR-2026-00042."""
    count = db.query(CitizenReport).count()
    year = datetime.datetime.utcnow().year
    return f"NR-{year}-{str(count + 1).zfill(5)}"

@router.post("/", response_model=CitizenReportOut, status_code=status.HTTP_201_CREATED)
def submit_citizen_report(
    report_in: CitizenReportCreate,
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db)
):
    """Submit a new logistics complaint/disruption report (any authenticated user)."""
    complaint_ref = generate_complaint_ref(db)
    
    new_report = CitizenReport(
        id=uuid.uuid4(),
        complaint_ref=complaint_ref,
        reporter_id=current_user.id,
        category=report_in.category,
        description=report_in.description,
        location_text=report_in.location_text,
        longitude=report_in.longitude,
        latitude=report_in.latitude,
        photo_url=report_in.photo_url,
        status="SUBMITTED"
    )
    
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report

@router.get("/my", response_model=List[CitizenReportOut])
def get_my_reports(
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db)
):
    """Get the authenticated user's own complaint reports."""
    reports = db.query(CitizenReport)\
        .filter(CitizenReport.reporter_id == current_user.id)\
        .order_by(CitizenReport.created_at.desc())\
        .all()
    return reports

@router.get("/", response_model=List[CitizenReportOut])
def list_all_reports(
    status_filter: str = None,
    current_user: User = Depends(require_control_room),
    db: Session = Depends(get_db)
):
    """Admin/Control Room: View all citizen complaint reports."""
    query = db.query(CitizenReport)
    if status_filter:
        query = query.filter(CitizenReport.status == status_filter)
    return query.order_by(CitizenReport.created_at.desc()).all()

@router.get("/{report_id}", response_model=CitizenReportOut)
def get_report(
    report_id: str,
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db)
):
    """Get a specific report. Users can only view their own; Control Room/Admin can view all."""
    report = db.query(CitizenReport).filter_by(id=report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Authorization: own report OR elevated role
    from app.auth.security import normalize_role
    elevated_roles = {"admin", "control room officer"}
    if str(report.reporter_id) != str(current_user.id) and \
       normalize_role(current_user.role) not in elevated_roles:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    return report

@router.put("/{report_id}/status", response_model=CitizenReportOut)
def update_report_status(
    report_id: str,
    status_in: CitizenReportStatusUpdate,
    current_user: User = Depends(require_control_room),
    db: Session = Depends(get_db)
):
    """Control Room/Admin: Update a citizen report's lifecycle status."""
    valid_statuses = {
        "SUBMITTED", "UNDER_REVIEW", "VERIFIED", 
        "RESPONSE_ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"
    }
    if status_in.new_status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        )
    
    report = db.query(CitizenReport).filter_by(id=report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report.status = status_in.new_status
    if status_in.admin_notes:
        report.admin_notes = status_in.admin_notes
    report.reviewed_by_id = current_user.id
    report.updated_at = datetime.datetime.utcnow()
    
    if status_in.new_status in ("RESOLVED", "CLOSED"):
        report.resolved_at = datetime.datetime.utcnow()
    
    db.commit()
    db.refresh(report)
    return report
