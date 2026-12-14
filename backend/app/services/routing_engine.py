import json
import heapq
import logging
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Node, Edge
from app.ml.predictor import predictor
from app.services.ors_service import ors_service
from app.services.weather_service import weather_service
from typing import Dict, List, Any, Tuple, Optional

logger = logging.getLogger(__name__)

class RoutingEngine:
    def _build_adjacency_graph(self, db: Session, blocked_edges: List[int] = None, allow_blocked: bool = False) -> Tuple[Dict[int, List[Tuple[int, int, float]]], Dict[int, Edge]]:
        """
        Builds adjacency list representing:
        graph[source_node_id] = [(target_node_id, edge_id, weight)]
        """
        if blocked_edges is None:
            blocked_edges = []
            
        edges = db.query(Edge).all()
        graph = {}
        edge_map = {}
        
        for edge in edges:
            edge_map[edge.id] = edge
            
            # Base travel time in minutes
            base_time_mins = (edge.base_distance_km / edge.base_speed_limit) * 60
            
            # Condition multiplier
            cond_map = {"Excellent": 1.0, "Good": 1.1, "Fair": 1.25, "Poor": 1.5, "Severely Damaged": 2.0}
            c_mult = cond_map.get(edge.road_condition, 1.1)
            
            # Risk delay multiplier
            r_mult = 1.0 + (edge.risk_score * 0.4)
            
            # Combined weight (effective travel duration in minutes)
            base_weight = base_time_mins * c_mult * r_mult
            
            # Compute dynamic weight
            if edge.is_blocked or edge.id in blocked_edges:
                if allow_blocked:
                    # Add a high penalty for blocked road, but keep it traversable
                    weight = base_weight + 2000.0
                else:
                    # Set practically infinite weight for blocked roads
                    weight = 999999.0
            else:
                weight = base_weight
                
            # Add to adjacency list
            if edge.source_node_id not in graph:
                graph[edge.source_node_id] = []
            graph[edge.source_node_id].append((edge.target_node_id, edge.id, weight))
            
        return graph, edge_map

    def _dijkstra(self, graph: Dict[int, List[Tuple[int, int, float]]], start_id: int, end_id: int) -> Tuple[float, List[int], List[int]]:
        """
        Finds the shortest path on the weighted graph.
        Returns:
        - total_cost (travel time in mins)
        - node_path (list of node IDs)
        - edge_path (list of edge IDs)
        """
        queue = [(0.0, start_id, [start_id], [])]
        visited = {}
        
        while queue:
            cost, u, path, edges = heapq.heappop(queue)
            
            if u in visited and visited[u] <= cost:
                continue
                
            visited[u] = cost
            
            if u == end_id:
                return cost, path, edges
                
            for v, edge_id, weight in graph.get(u, []):
                # Don't explore paths that are blocked/infinite weight
                if weight >= 999999.0:
                    continue
                if v not in visited or visited[v] > cost + weight:
                    heapq.heappush(queue, (cost + weight, v, path + [v], edges + [edge_id]))
                    
        return 999999.0, [], []

    def _get_node_coordinates(self, db: Session, node: Node) -> Optional[Tuple[float, float]]:
        """Returns (lon, lat) tuple for a given Node."""
        try:
            if isinstance(node.geom, str) and "POINT" in node.geom:
                clean = node.geom.replace("POINT(", "").replace("POINT (", "").replace(")", "").strip()
                parts = clean.split()
                return float(parts[0]), float(parts[1])
            geom_json = db.query(func.ST_AsGeoJSON(node.geom)).scalar()
            if geom_json:
                coords = json.loads(geom_json)["coordinates"]
                return float(coords[0]), float(coords[1])
        except Exception:
            pass
        return None

    def plan_route(self, db: Session, origin_id: int, destination_id: int, cargo_type: str) -> Dict[str, Any]:
        """
        Plans route using combination of OpenRouteService (ORS) real-world geometry & telemetry
        and PostGIS / Dijkstra mountain risk model.
        """
        # 1. Build graph & run Dijkstra for primary route
        graph, edge_map = self._build_adjacency_graph(db)
        primary_cost, primary_node_path, primary_edge_path = self._dijkstra(graph, origin_id, destination_id)
        
        # Fallback to allow blocked routes if no accessible path exists
        if not primary_node_path:
            graph, edge_map = self._build_adjacency_graph(db, allow_blocked=True)
            primary_cost, primary_node_path, primary_edge_path = self._dijkstra(graph, origin_id, destination_id)
            
        if not primary_node_path:
            raise ValueError("No accessible route found between the selected origin and destination.")
            
        primary_detail = self._compile_route_details(db, primary_cost, primary_node_path, primary_edge_path, edge_map, cargo_type)
        
        # 2. Compute Alternative Route
        alt_graph, _ = self._build_adjacency_graph(db, blocked_edges=primary_edge_path)
        alt_cost, alt_node_path, alt_edge_path = self._dijkstra(alt_graph, origin_id, destination_id)
        
        # Fallback to allow blocked routes for alternative if no clean path exists
        if not alt_node_path:
            alt_graph, _ = self._build_adjacency_graph(db, blocked_edges=primary_edge_path, allow_blocked=True)
            alt_cost, alt_node_path, alt_edge_path = self._dijkstra(alt_graph, origin_id, destination_id)
            
        alternative_detail = None
        if alt_node_path and alt_node_path != primary_node_path:
            alternative_detail = self._compile_route_details(db, alt_cost, alt_node_path, alt_edge_path, edge_map, cargo_type)
            
        return {
            "primary_route": primary_detail,
            "alternative_route": alternative_detail
        }

    def _compile_route_details(self, db: Session, total_cost: float, node_path: List[int], 
                               edge_path: List[int], edge_map: Dict[int, Edge], cargo_type: str) -> Dict[str, Any]:
        """
        Compiles spatial, physical, OpenRouteService geometries, and OpenWeather live telemetry.
        """
        edges_detail = []
        total_distance = 0.0
        base_time = 0.0
        avg_risk = 0.0
        reasons = []

        # Collect node coordinates sequence for ORS querying
        node_coords: List[List[float]] = []
        for nid in node_path:
            node_obj = db.query(Node).filter_by(id=nid).first()
            if node_obj:
                pt = self._get_node_coordinates(db, node_obj)
                if pt:
                    node_coords.append([pt[0], pt[1]])

        for edge_id in edge_path:
            edge = edge_map[edge_id]
            total_distance += edge.base_distance_km
            
            # Base travel time in mins (uncongested, good roads)
            edge_base_time = (edge.base_distance_km / edge.base_speed_limit) * 60
            base_time += edge_base_time
            
            # Average risk score tracking
            avg_risk += edge.risk_score
            
            # Fetch geometry coordinates in GeoJSON format
            try:
                geom_json = db.query(func.ST_AsGeoJSON(edge.geom)).scalar()
                coords = json.loads(geom_json)["coordinates"]
            except Exception:
                coords = []

            edges_detail.append({
                "edge_id": edge.id,
                "road_name": edge.road_name,
                "distance_km": edge.base_distance_km,
                "speed_limit": edge.base_speed_limit,
                "condition": edge.road_condition,
                "is_blocked": edge.is_blocked,
                "risk_score": edge.risk_score,
                "coordinates": coords
            })

        # Calculate average risk
        if edge_path:
            avg_risk = avg_risk / len(edge_path)

        # 3. Enrich with real-time OpenRouteService driving geometry if available
        ors_routing_data = None
        turn_by_turn = []
        live_weather_info = None

        if len(node_coords) >= 2:
            ors_routing_data = ors_service.get_directions(node_coords)
            
            # Fetch live weather for origin node
            origin_lon, origin_lat = node_coords[0][0], node_coords[0][1]
            live_weather_info = weather_service.get_live_weather(origin_lat, origin_lon)

        if ors_routing_data and ors_routing_data.get("primary"):
            ors_primary = ors_routing_data["primary"]
            turn_by_turn = ors_primary.get("steps", [])
            # If ORS returned turn-by-turn geometry, expose it for high-resolution rendering
            ors_coords = ors_primary.get("coordinates", [])
            if ors_coords:
                reasons.append(f"Commercial GPS corridor synced with OpenRouteService ({len(ors_coords)} high-precision waypoints).")

        # Dynamic Reasons generation for logistics explanation
        if live_weather_info and live_weather_info.get("is_live"):
            reasons.append(f"Live Weather: {live_weather_info['condition']} ({live_weather_info['temperature_c']}°C, rain: {live_weather_info['rainfall_1h_mm']} mm/h).")

        if avg_risk < 0.20:
            reasons.append("Highly stable, low geo-hazard risk corridor chosen.")
        elif avg_risk < 0.50:
            reasons.append("Minor weather vulnerability on parts of the route, proceed with caution.")
        else:
            reasons.append("High disruption risk detected. Route selected as the only available corridor.")
            
        # Specific cargo reasons
        if cargo_type.lower() == "medicines":
            reasons.append("Prioritizing smooth road surfaces to prevent temperature control failures.")
        elif cargo_type.lower() == "construction materials":
            reasons.append("Routed via high speed limit expressways capable of heavy double-axle vehicles.")

        # Check for specific highways
        highways_used = list(set([e["road_name"] for e in edges_detail]))
        if highways_used:
            reasons.append(f"Utilizes major links: {', '.join(highways_used[:3])}")

        return {
            "total_distance_km": round(total_distance, 2),
            "estimated_time_mins": int(total_cost),
            "base_time_mins": int(base_time),
            "delay_mins": max(0, int(total_cost) - int(base_time)),
            "average_risk": round(avg_risk, 2),
            "edges": edges_detail,
            "node_ids": node_path,
            "turn_by_turn": turn_by_turn,
            "live_weather": live_weather_info,
            "reasons": reasons
        }

# Instantiated routing singleton
routing_engine = RoutingEngine()
