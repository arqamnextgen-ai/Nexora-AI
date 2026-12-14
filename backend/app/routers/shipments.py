from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Shipment, Vehicle, Node, User
from app.schemas import ShipmentCreate, ShipmentOut
from app.services.routing_engine import routing_engine
from app.auth.security import require_logistics_operator
from typing import List
import datetime
import uuid

router = APIRouter(prefix="/shipments", tags=["Essential Supply Management"])

@router.get("/", response_model=List[ShipmentOut])
def list_shipments(db: Session = Depends(get_db)):
    shipments = db.query(Shipment).order_by(Shipment.status.desc(), Shipment.cargo_type).all()
    return shipments

@router.post("/", response_model=ShipmentOut, status_code=status.HTTP_201_CREATED)
def create_shipment(shipment_in: ShipmentCreate, db: Session = Depends(get_db), current_user: User = Depends(require_logistics_operator)):
    # Verify nodes
    origin = db.query(Node).filter_by(id=shipment_in.origin_node_id).first()
    dest = db.query(Node).filter_by(id=shipment_in.destination_node_id).first()
    if not origin or not dest:
        raise HTTPException(status_code=400, detail="Invalid origin or destination node selected.")
        
    # Calculate routing to save route path and ETAs
    try:
        route_plan = routing_engine.plan_route(
            db=db,
            origin_id=shipment_in.origin_node_id,
            destination_id=shipment_in.destination_node_id,
            cargo_type=shipment_in.cargo_type
        )
        primary = route_plan["primary_route"]
        
        # Verify vehicle if provided
        vehicle = None
        if shipment_in.vehicle_id:
            vehicle = db.query(Vehicle).filter_by(id=shipment_in.vehicle_id).first()
            if not vehicle:
                raise HTTPException(status_code=400, detail="Assigned vehicle not found.")
            if vehicle.status != "Idle":
                # Force idle reset for demo purposes
                vehicle.status = "Idle"
                db.commit()
                
        # Create shipment
        new_shipment = Shipment(
            id=uuid.uuid4(),
            cargo_type=shipment_in.cargo_type,
            quantity_kg=shipment_in.quantity_kg,
            origin_node_id=shipment_in.origin_node_id,
            destination_node_id=shipment_in.destination_node_id,
            vehicle_id=shipment_in.vehicle_id,
            status="In Transit" if shipment_in.vehicle_id else "Pending",
            base_travel_time_mins=primary["base_time_mins"],
            current_eta=datetime.datetime.utcnow() + datetime.timedelta(minutes=primary["estimated_time_mins"]) if shipment_in.vehicle_id else None,
            delay_minutes=primary["delay_mins"],
            route_path=primary["node_ids"],
            risk_score=primary["average_risk"]
        )
        
        db.add(new_shipment)
        db.commit()
        db.refresh(new_shipment)
        
        # Trigger vehicle movement status
        if vehicle:
            vehicle.status = "EnRoute"
            vehicle.current_geom = origin.geom # place vehicle at origin
            db.commit()
            
        return new_shipment
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to compile route details: {str(e)}")
