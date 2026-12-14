import json
import datetime
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Vehicle, User, Shipment, Node
from app.schemas import VehicleOut, VehicleCreate, VehicleApprovalUpdate
from app.services.simulator import simulator
from app.auth.security import require_logistics_operator, require_control_room, require_authenticated_user
from typing import List, Optional

router = APIRouter(prefix="/vehicles", tags=["Fleet Tracking & Telemetry"])

@router.get("/", response_model=List[VehicleOut])
def list_vehicles(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).order_by(Vehicle.license_plate.asc()).all()
    
    out = []
    for vehicle in vehicles:
        lng, lat = None, None
        if vehicle.current_geom:
            geom_json = db.query(func.ST_AsGeoJSON(vehicle.current_geom)).scalar()
            if geom_json:
                coords = json.loads(geom_json)["coordinates"]
                lng = coords[0]
                lat = coords[1]
            
        out.append(VehicleOut(
            id=vehicle.id,
            license_plate=vehicle.license_plate,
            operator_name=vehicle.operator_name,
            phone_number=vehicle.phone_number,
            longitude=lng,
            latitude=lat,
            speed=vehicle.speed,
            status=vehicle.status,
            last_ping=vehicle.last_ping
        ))
        
    return out

@router.post("/register", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def register_vehicle(
    veh_in: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """
    Logistics Operator & Admins can register a vehicle and its cargo.
    Newly registered vehicles start with status 'Pending' awaiting Admin/Control Room approval.
    """
    existing = db.query(Vehicle).filter_by(license_plate=veh_in.license_plate).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A vehicle with license plate '{veh_in.license_plate}' is already registered."
        )
    
    # Initial location: Default to Guwahati Hub node or (91.7362, 26.1445)
    geom_wkt = "SRID=4326;POINT(91.7362 26.1445)"
    if veh_in.origin_node_id:
        origin_node = db.query(Node).filter_by(id=veh_in.origin_node_id).first()
        if origin_node and origin_node.geom:
            geom_wkt = f"SRID=4326;{origin_node.geom}"

    new_vehicle = Vehicle(
        license_plate=veh_in.license_plate.strip().upper(),
        operator_name=veh_in.operator_name.strip(),
        phone_number=veh_in.phone_number.strip(),
        status="Pending",
        speed=0.0,
        current_geom=geom_wkt
    )
    db.add(new_vehicle)
    db.commit()
    db.refresh(new_vehicle)

    # If cargo information is provided, create associated shipment
    if veh_in.cargo_type and veh_in.origin_node_id and veh_in.destination_node_id:
        new_shipment = Shipment(
            cargo_type=veh_in.cargo_type,
            quantity_kg=veh_in.quantity_kg or 500.0,
            origin_node_id=veh_in.origin_node_id,
            destination_node_id=veh_in.destination_node_id,
            vehicle_id=new_vehicle.id,
            status="Pending"
        )
        db.add(new_shipment)
        db.commit()

    lng, lat = 91.7362, 26.1445
    return VehicleOut(
        id=new_vehicle.id,
        license_plate=new_vehicle.license_plate,
        operator_name=new_vehicle.operator_name,
        phone_number=new_vehicle.phone_number,
        longitude=lng,
        latitude=lat,
        speed=new_vehicle.speed,
        status=new_vehicle.status,
        last_ping=new_vehicle.last_ping
    )

@router.put("/{vehicle_id}/approval", response_model=VehicleOut)
def update_vehicle_approval(
    vehicle_id: str,
    update_in: VehicleApprovalUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_control_room)
):
    """
    Admin and Control Room Officer can Approve or Reject registered vehicles.
    """
    vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    new_status = update_in.status.strip()
    if new_status not in ["Approved", "Rejected", "Pending", "Idle", "EnRoute", "Delayed", "Maintenance"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid status. Must be 'Approved', 'Rejected', or 'Pending'."
        )
    
    # If Approved, update to 'Approved' (or 'Idle' for telemetry availability)
    vehicle.status = new_status
    
    # Also update any pending shipment for this vehicle
    for shipment in vehicle.shipments:
        if new_status == "Approved":
            shipment.status = "Pending"  # Ready to dispatch
        elif new_status == "Rejected":
            shipment.status = "Cancelled"
            
    db.commit()
    db.refresh(vehicle)
    
    lng, lat = None, None
    if vehicle.current_geom:
        geom_json = db.query(func.ST_AsGeoJSON(vehicle.current_geom)).scalar()
        if geom_json:
            coords = json.loads(geom_json)["coordinates"]
            lng, lat = coords[0], coords[1]

    return VehicleOut(
        id=vehicle.id,
        license_plate=vehicle.license_plate,
        operator_name=vehicle.operator_name,
        phone_number=vehicle.phone_number,
        longitude=lng,
        latitude=lat,
        speed=vehicle.speed,
        status=vehicle.status,
        last_ping=vehicle.last_ping
    )

@router.delete("/{vehicle_id}")
def delete_vehicle(
    vehicle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_control_room)
):
    vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    # Clear vehicle_id in associated shipments
    for shipment in vehicle.shipments:
        shipment.vehicle_id = None
        
    db.delete(vehicle)
    db.commit()
    return {"status": "success", "message": f"Vehicle {vehicle.license_plate} deleted successfully."}

@router.post("/simulator/step")
def trigger_simulator_step(db: Session = Depends(get_db), current_user: User = Depends(require_logistics_operator)):
    """Triggers one step forward in vehicle movement simulation (mock telemetry ping)."""
    try:
        simulator.update_positions(db)
        return {"status": "success", "message": "Simulation coordinates updated successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation error: {str(e)}")

# =========================================================================
# LIVE TRIP NAVIGATION, TELEMETRY & AUTOMATIC REROUTING SYSTEM
# =========================================================================
from app.schemas import TripStartRequest, TripRerouteRequest, TripTelemetryUpdate
from app.services.routing_engine import routing_engine

# Active trips state store
ACTIVE_TRIPS: dict = {}

# Pre-seeded realistic completed trip history for North Eastern corridors
TRIP_HISTORY: list = [
    {
        "trip_id": "TRIP-NER-2026-0881",
        "vehicle_plate": "AS-01-EC-9042",
        "vehicle_type": "Tata 10T Cargo Carrier",
        "operator_name": "Rajiv Bora",
        "origin_name": "Guwahati Hub (Assam)",
        "destination_name": "Tawang Depot (Arunachal Pradesh)",
        "cargo_type": "Critical Medicines & Oxygen",
        "distance_km": 420.5,
        "duration_text": "9h 15m",
        "status": "Completed",
        "completed_at": (datetime.datetime.utcnow() - datetime.timedelta(days=1, hours=4)).isoformat(),
        "route_corridor": "NH-27 -> NH-15 -> NH-13 (Sela Pass)",
        "incidents_encountered": "1 Landslide bypass via Bhalukpong detour (resolved)"
    },
    {
        "trip_id": "TRIP-NER-2026-0879",
        "vehicle_plate": "AS-01-MED-108",
        "vehicle_type": "Emergency Medical Van",
        "operator_name": "Biplab Sharma",
        "origin_name": "Tezpur Junction (Assam)",
        "destination_name": "Itanagar Hub (Arunachal Pradesh)",
        "cargo_type": "Emergency Vaccines & Blood Units",
        "distance_km": 155.0,
        "duration_text": "3h 40m",
        "status": "Completed",
        "completed_at": (datetime.datetime.utcnow() - datetime.timedelta(days=2)).isoformat(),
        "route_corridor": "NH-15 Corridor",
        "incidents_encountered": "None — Clear transit"
    },
    {
        "trip_id": "TRIP-NER-2026-0874",
        "vehicle_plate": "MZ-01-T-4401",
        "vehicle_type": "Medium Carrier (5T)",
        "operator_name": "Lalremruata",
        "origin_name": "Silchar Junction (Assam)",
        "destination_name": "Aizawl Depot (Mizoram)",
        "cargo_type": "Food Rations & Essential Grains",
        "distance_km": 178.0,
        "duration_text": "5h 10m",
        "status": "Completed",
        "completed_at": (datetime.datetime.utcnow() - datetime.timedelta(days=3)).isoformat(),
        "route_corridor": "NH-306 Hilly Corridor",
        "incidents_encountered": "Mud accumulation on slope (caution speed 30km/h)"
    }
]

@router.post("/{vehicle_id}/start-trip")
def start_vehicle_trip(
    vehicle_id: str,
    trip_in: TripStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """
    Start a live GPS navigation trip for a registered vehicle.
    Calculates primary risk-aware route and alternative detour options.
    """
    vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    origin_id = trip_in.origin_node_id or 1  # Default Guwahati Hub
    dest_id = trip_in.destination_node_id
    cargo = trip_in.cargo_type or "medicines"

    try:
        route_plan = routing_engine.plan_route(
            db=db,
            origin_id=origin_id,
            destination_id=dest_id,
            cargo_type=cargo
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Routing error: {str(e)}")

    primary = route_plan["primary_route"]
    alt = route_plan.get("alternative_route")

    # Extract all coordinate points along the route
    all_coords = []
    for edge in primary["edges"]:
        if edge.get("coordinates"):
            all_coords.extend(edge["coordinates"])

    if not all_coords:
        # Fallback coordinates if node path exists
        all_coords = [[91.7362, 26.1445], [92.7926, 26.6528], [91.8594, 27.5856]]

    start_point = all_coords[0]

    # Update vehicle status in database
    vehicle.status = "EnRoute"
    vehicle.speed = trip_in.speed_kmh or 42.0
    vehicle.current_geom = f"SRID=4326;POINT({start_point[0]} {start_point[1]})"
    vehicle.last_ping = datetime.datetime.utcnow()
    db.commit()

    # Create active trip object
    origin_node = db.query(Node).filter_by(id=origin_id).first()
    dest_node = db.query(Node).filter_by(id=dest_id).first()

    origin_name = origin_node.name if origin_node else "Guwahati Hub"
    dest_name = dest_node.name if dest_node else "Tawang Depot"

    trip_data = {
        "trip_id": f"TRIP-NER-2026-{uuid.uuid4().hex[:6].upper()}",
        "vehicle_id": str(vehicle.id),
        "license_plate": vehicle.license_plate,
        "operator_name": vehicle.operator_name,
        "phone_number": vehicle.phone_number,
        "origin_id": origin_id,
        "origin_name": origin_name,
        "destination_id": dest_id,
        "destination_name": dest_name,
        "cargo_type": cargo,
        "cargo_name": trip_in.cargo_name or cargo.capitalize(),
        "speed": trip_in.speed_kmh or 42.0,
        "total_distance_km": primary["total_distance_km"],
        "estimated_time_mins": primary["estimated_time_mins"],
        "average_risk": primary["average_risk"],
        "route_coordinates": all_coords,
        "current_coordinate": start_point,
        "progress_percent": 0.0,
        "current_step_index": 0,
        "status": "In Transit",
        "started_at": datetime.datetime.utcnow().isoformat(),
        "active_corridor": primary["edges"][0]["road_name"] if primary["edges"] else "NH-13",
        "has_active_hazard": False,
        "hazard_details": None,
        "primary_route": primary,
        "alternative_route": alt
    }

    ACTIVE_TRIPS[str(vehicle.id)] = trip_data

    return {
        "status": "success",
        "message": f"Trip started for vehicle {vehicle.license_plate} to {dest_name}",
        "trip": trip_data
    }

@router.get("/{vehicle_id}/active-trip")
def get_active_vehicle_trip(vehicle_id: str, db: Session = Depends(get_db)):
    """Get active navigation trip details for a specific vehicle."""
    trip = ACTIVE_TRIPS.get(str(vehicle_id))
    if not trip:
        # Check if vehicle exists
        vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found")
        return {"active": False, "trip": None}
    return {"active": True, "trip": trip}

@router.post("/{vehicle_id}/telemetry")
def update_vehicle_telemetry(
    vehicle_id: str,
    telemetry_in: TripTelemetryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """Update live GPS telemetry (location, speed, progress) for a vehicle."""
    vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    vehicle.current_geom = f"SRID=4326;POINT({telemetry_in.longitude} {telemetry_in.latitude})"
    vehicle.speed = telemetry_in.speed
    vehicle.last_ping = datetime.datetime.utcnow()
    db.commit()

    trip = ACTIVE_TRIPS.get(str(vehicle_id))
    if trip:
        trip["current_coordinate"] = [telemetry_in.longitude, telemetry_in.latitude]
        trip["speed"] = telemetry_in.speed
        if telemetry_in.progress_percent is not None:
            trip["progress_percent"] = min(100.0, max(0.0, telemetry_in.progress_percent))

    return {"status": "success", "vehicle_id": vehicle_id, "speed": vehicle.speed}

@router.post("/{vehicle_id}/reroute")
def reroute_active_vehicle(
    vehicle_id: str,
    reroute_in: TripRerouteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """
    Accept alternative route and apply safer detour for the active trip.
    """
    trip = ACTIVE_TRIPS.get(str(vehicle_id))
    if not trip:
        raise HTTPException(status_code=400, detail="No active trip found for this vehicle.")

    alt = trip.get("alternative_route")
    if not alt:
        # Re-compute alternate route
        route_plan = routing_engine.plan_route(
            db=db,
            origin_id=trip["origin_id"],
            destination_id=trip["destination_id"],
            cargo_type=trip["cargo_type"]
        )
        alt = route_plan.get("alternative_route") or route_plan["primary_route"]

    # Extract alternative coordinates
    alt_coords = []
    for edge in alt["edges"]:
        if edge.get("coordinates"):
            alt_coords.extend(edge["coordinates"])

    if alt_coords:
        trip["route_coordinates"] = alt_coords
        trip["total_distance_km"] = alt["total_distance_km"]
        trip["estimated_time_mins"] = alt["estimated_time_mins"]
        trip["average_risk"] = alt["average_risk"]
        trip["active_corridor"] = alt["edges"][0]["road_name"] if alt["edges"] else "NH-27 / NH-15 Detour"
        trip["has_active_hazard"] = False
        trip["hazard_details"] = None
        trip["rerouted"] = True
        trip["reroute_reason"] = reroute_in.reason or "Bypassed landslide via verified alternative corridor"

    return {
        "status": "success",
        "message": f"Vehicle {trip['license_plate']} successfully rerouted onto safer corridor.",
        "trip": trip
    }

@router.post("/{vehicle_id}/end-trip")
def end_vehicle_trip(
    vehicle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_authenticated_user)
):
    """
    End active trip, record to history, and set vehicle back to Idle.
    """
    vehicle = db.query(Vehicle).filter_by(id=vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    trip = ACTIVE_TRIPS.pop(str(vehicle_id), None)
    if trip:
        # Calculate duration
        start_dt = datetime.datetime.fromisoformat(trip["started_at"])
        duration_mins = max(1, int((datetime.datetime.utcnow() - start_dt).total_seconds() / 60))
        hours = duration_mins // 60
        mins = duration_mins % 60
        duration_text = f"{hours}h {mins}m" if hours > 0 else f"{mins}m"

        history_item = {
            "trip_id": trip["trip_id"],
            "vehicle_plate": trip["license_plate"],
            "vehicle_type": "Logistics Vehicle",
            "operator_name": trip["operator_name"],
            "origin_name": trip["origin_name"],
            "destination_name": trip["destination_name"],
            "cargo_type": trip["cargo_name"],
            "distance_km": trip["total_distance_km"],
            "duration_text": duration_text,
            "status": "Completed",
            "completed_at": datetime.datetime.utcnow().isoformat(),
            "route_corridor": trip["active_corridor"],
            "incidents_encountered": "Detour applied (cleared)" if trip.get("rerouted") else "None — Safe transit"
        }
        TRIP_HISTORY.insert(0, history_item)

    vehicle.status = "Idle"
    vehicle.speed = 0.0
    db.commit()

    return {"status": "success", "message": f"Trip ended for vehicle {vehicle.license_plate}."}

@router.get("/trips/history")
def get_trip_history(db: Session = Depends(get_db)):
    """Returns trip history of completed journeys across North Eastern corridors."""
    return TRIP_HISTORY
