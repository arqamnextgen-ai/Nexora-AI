import json
import asyncio
from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Alert
from app.schemas import AlertOut
from typing import List

router = APIRouter(prefix="/alerts", tags=["Emergency Alerts & SSE Stream"])

@router.get("/", response_model=List[AlertOut])
def list_alerts(db: Session = Depends(get_db)):
    alerts = db.query(Alert).filter(Alert.is_active == True).order_by(Alert.created_at.desc()).all()
    
    out = []
    for alert in alerts:
        lng, lat = None, None
        if alert.geom:
            geom_json = db.query(func.ST_AsGeoJSON(alert.geom)).scalar()
            coords = json.loads(geom_json)["coordinates"]
            lng = coords[0]
            lat = coords[1]
            
        out.append(AlertOut(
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
        ))
    return out

@router.get("/stream")
def stream_alerts(request: Request, db: Session = Depends(get_db)):
    """SSE endpoint streaming live alerts directly to the dashboard."""
    async def event_generator():
        # Track last processed alert timestamp to stream only new additions
        last_checked = Alert.created_at
        last_time = None
        
        while True:
            # Check client disconnect
            if await request.is_disconnected():
                break
                
            # Query for new active alerts
            local_db = next(get_db())
            try:
                query = local_db.query(Alert).filter(Alert.is_active == True)
                if last_time:
                    query = query.filter(Alert.created_at > last_time)
                new_alerts = query.order_by(Alert.created_at.asc()).all()
                
                for alert in new_alerts:
                    last_time = alert.created_at
                    lng, lat = None, None
                    if alert.geom:
                        geom_json = local_db.query(func.ST_AsGeoJSON(alert.geom)).scalar()
                        coords = json.loads(geom_json)["coordinates"]
                        lng = coords[0]
                        lat = coords[1]
                        
                    data = {
                        "id": str(alert.id),
                        "alert_type": alert.alert_type,
                        "message_en": alert.message_en,
                        "message_hi": alert.message_hi,
                        "message_as": alert.message_as,
                        "severity": alert.severity,
                        "longitude": lng,
                        "latitude": lat,
                        "created_at": alert.created_at.isoformat()
                    }
                    yield f"data: {json.dumps(data)}\n\n"
                    
                # Standard heart-beat check
                if not new_alerts:
                    # Initialize last time tracker if fresh start
                    if not last_time:
                        latest = local_db.query(Alert).order_by(Alert.created_at.desc()).first()
                        if latest:
                            last_time = latest.created_at
                    yield f"data: {json.dumps({'ping': True})}\n\n"
            finally:
                local_db.close()
                
            await asyncio.sleep(4)
            
    return StreamingResponse(event_generator(), media_type="text/event-stream")

@router.post("/sachet/trigger")
def trigger_sachet_alert(db: Session = Depends(get_db)):
    """
    Ingests and normalizes an official SACHET-format NDMA weather warning into the multi-agent pipeline.
    """
    from app.connectors.sachet_connector import sachet_connector
    alerts = sachet_connector.fetch_alerts()
    if not alerts:
        return {"status": "info", "message": "No new government alerts found."}
    
    result = sachet_connector.process_and_store_alert(db, alerts[0])
    return {
        "status": "success",
        "message": "SACHET alert ingested and processed through NEXORA Multi-Agent pipeline.",
        "orchestration": result
    }

@router.post("/ingest")
def ingest_custom_alert(payload: dict, db: Session = Depends(get_db)):
    """
    Standard CAP-style external alert ingestion endpoint.
    """
    from app.connectors.sachet_connector import sachet_connector
    result = sachet_connector.process_and_store_alert(db, payload)
    return {
        "status": "success",
        "message": "CAP Alert normalized and dispatched into multi-agent assessment pipeline.",
        "orchestration": result
    }

