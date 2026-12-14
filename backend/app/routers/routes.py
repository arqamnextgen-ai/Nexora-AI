from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.schemas import RoutePlanRequest, RoutePlanResponse
from app.services.routing_engine import routing_engine
from app.auth.security import require_authenticated_user

router = APIRouter(prefix="/routes", tags=["Dynamic Routing Engine"])

@router.post("/plan", response_model=RoutePlanResponse)
def plan_route(request: RoutePlanRequest, db: Session = Depends(get_db), current_user: User = Depends(require_authenticated_user)):
    try:
        route_plan = routing_engine.plan_route(
            db=db,
            origin_id=request.origin_node_id,
            destination_id=request.destination_node_id,
            cargo_type=request.cargo_type
        )
        return route_plan
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Routing error: {str(e)}")

@router.get("/network")
def get_network(db: Session = Depends(get_db)):
    """Serves the live PostGIS network of roads and hubs to the interactive map."""
    from app.models import Node, Edge
    import json
    from sqlalchemy import func
    
    nodes = db.query(Node).all()
    edges = db.query(Edge).all()
    
    nodes_out = []
    for node in nodes:
        geom_json = db.query(func.ST_AsGeoJSON(node.geom)).scalar()
        coords = json.loads(geom_json)["coordinates"] if geom_json else [0.0, 0.0]
        nodes_out.append({
            "id": node.id,
            "name": node.name,
            "lng": coords[0],
            "lat": coords[1],
            "is_hub": node.is_hub
        })
        
    edges_out = []
    for edge in edges:
        geom_json = db.query(func.ST_AsGeoJSON(edge.geom)).scalar()
        coords = json.loads(geom_json)["coordinates"] if geom_json else []
        edges_out.append({
            "id": edge.id,
            "source": edge.source_node_id,
            "target": edge.target_node_id,
            "road_name": edge.road_name,
            "cond": edge.road_condition,
            "risk": edge.risk_score,
            "blocked": edge.is_blocked,
            "coordinates": coords
        })
        
    return {"nodes": nodes_out, "edges": edges_out}

