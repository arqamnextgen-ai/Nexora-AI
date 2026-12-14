import json
import datetime
import re
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Vehicle, Shipment, Node, Edge, Alert
from typing import Optional

class VehicleSimulator:
    def parse_wkt_point(self, wkt_str: str) -> Optional[tuple]:
        """Parses a POINT(lng lat) string into (longitude, latitude) floats."""
        if not wkt_str:
            return None
        # Support string format direct from database or WKT
        match = re.search(r"POINT\s*\(\s*([-\d\.]+)\s+([-\d\.]+)\s*\)", wkt_str, re.IGNORECASE)
        if match:
            return float(match.group(1)), float(match.group(2))
        return None

    def update_positions(self, db: Session):
        """
        Processes active shipments, moves vehicles forward along their paths,
        handles roadblocks, and finishes shipments on arrival.
        """
        # Find active shipments
        active_shipments = db.query(Shipment).filter(Shipment.status.in_(["In Transit", "Delayed"])).all()
        
        for shipment in active_shipments:
            if not shipment.vehicle_id or not shipment.route_path:
                continue
                
            vehicle = db.query(Vehicle).filter_by(id=shipment.vehicle_id).first()
            if not vehicle:
                continue
                
            # Get path nodes
            node_ids = shipment.route_path # list of node IDs
            if len(node_ids) < 2:
                continue
                
            # If vehicle doesn't have a starting position, set it to the origin node
            if not vehicle.current_geom:
                origin_node = db.query(Node).filter_by(id=shipment.origin_node_id).first()
                if origin_node:
                    geom_json = db.query(func.ST_AsGeoJSON(origin_node.geom)).scalar()
                    coords = json.loads(geom_json)["coordinates"]
                    vehicle.current_geom = f"POINT({coords[0]} {coords[1]})"
                    vehicle.speed = 0.0
                    vehicle.status = "EnRoute"
                    db.commit()
                continue
                
            # Find current coordinate
            current_geom_json = db.query(func.ST_AsGeoJSON(vehicle.current_geom)).scalar()
            curr_lng, curr_lat = json.loads(current_geom_json)["coordinates"]
            
            # Find which node we are moving towards.
            # We look at the list of node coordinates.
            target_node_idx = 1
            min_dist = float('inf')
            
            # Load all node coordinates on the path
            nodes_coords = []
            for n_id in node_ids:
                node = db.query(Node).filter_by(id=n_id).first()
                geom_json = db.query(func.ST_AsGeoJSON(node.geom)).scalar()
                coords = json.loads(geom_json)["coordinates"]
                nodes_coords.append((n_id, coords[0], coords[1]))
                
            # Find where we are on the path (closest to which node segment)
            # Find the segment [i, i+1] that we are currently traversing.
            # We can find the node i+1 that we are moving towards.
            target_idx = None
            for idx in range(len(nodes_coords) - 1):
                # Node A and B
                n_a_id, n_a_lng, n_a_lat = nodes_coords[idx]
                n_b_id, n_b_lng, n_b_lat = nodes_coords[idx+1]
                
                # Check if current point is between A and B or close to A
                # Distance to B
                dist_to_b = ((curr_lng - n_b_lng)**2 + (curr_lat - n_b_lat)**2)**0.5
                
                # Simple threshold: if we are close to B, target becomes B+1 (if B+1 exists)
                if dist_to_b < 0.05: # reached B
                    if idx + 1 == len(nodes_coords) - 1:
                        target_idx = len(nodes_coords) - 1 # final arrival
                        break
                    else:
                        target_idx = idx + 2 # target next node
                        break
                        
            if target_idx is None:
                # If we are starting or in the middle, head towards index 1
                target_idx = 1
                
            # Check if we arrived at destination
            if target_idx >= len(nodes_coords):
                # Arrived!
                vehicle.current_geom = nodes_coords[-1][1] # set to destination coord
                vehicle.speed = 0.0
                vehicle.status = "Idle"
                shipment.status = "Delivered"
                shipment.current_eta = datetime.datetime.utcnow()
                db.commit()
                continue
                
            # Heading to nodes_coords[target_idx]
            target_node_id, target_lng, target_lat = nodes_coords[target_idx]
            source_node_id = nodes_coords[target_idx-1][0]
            
            # Check if this edge is blocked!
            edge = db.query(Edge).filter(
                ((Edge.source_node_id == source_node_id) & (Edge.target_node_id == target_node_id)) |
                ((Edge.source_node_id == target_node_id) & (Edge.target_node_id == source_node_id))
            ).first()
            
            if edge and edge.is_blocked:
                # Highway blocked! Vehicle delayed
                vehicle.speed = 0.0
                vehicle.status = "Delayed"
                shipment.status = "Delayed"
                
                # Check if alert already exists for this delayed shipment
                alert_exists = db.query(Alert).filter(
                    Alert.alert_type == "delayed shipment",
                    Alert.message_en.like(f"%{vehicle.license_plate}%")
                ).first()
                
                if not alert_exists:
                    new_alert = Alert(
                        alert_type="delayed shipment",
                        message_en=f"ALERT: Shipment {shipment.id} delayed. Vehicle {vehicle.license_plate} is stuck due to roadblock on {edge.road_name}.",
                        message_hi=f"चेतावनी: शिपमेंट {shipment.id} में देरी। वाहन {vehicle.license_plate} सड़क बंद होने के कारण {edge.road_name} पर फंसा हुआ है।",
                        severity="High",
                        geom=vehicle.current_geom,
                        is_active=True
                    )
                    db.add(new_alert)
                db.commit()
                continue
            
            # Move vehicle towards target coordinate
            # Vector direction
            dir_lng = target_lng - curr_lng
            dir_lat = target_lat - curr_lat
            dist = (dir_lng**2 + dir_lat**2)**0.5
            
            # Speed based step size (approx 0.03 degree step (~3km) for prototype scale)
            step = 0.04
            
            if dist <= step:
                # Reached node
                new_lng = target_lng
                new_lat = target_lat
                vehicle.speed = 45.0
            else:
                # Step towards
                new_lng = curr_lng + (dir_lng / dist) * step
                new_lat = curr_lat + (dir_lat / dist) * step
                vehicle.speed = 55.0
                
            vehicle.current_geom = f"POINT({new_lng} {new_lat})"
            vehicle.status = "EnRoute"
            vehicle.last_ping = datetime.datetime.utcnow()
            
            # Recalculate ETA delay
            shipment.delay_minutes += 5 # increase delay slightly over simulation steps
            
            db.commit()

# Single instance of simulator
simulator = VehicleSimulator()
