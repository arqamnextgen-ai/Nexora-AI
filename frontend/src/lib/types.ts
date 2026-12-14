export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'Admin' | 'Control Room Officer' | 'Field Officer' | 'Logistics Operator';
  language_preference: 'en' | 'hi' | 'as' | 'bn' | 'mn';
}

export interface IncidentStatusHistory {
  id: string;
  incident_id: string;
  previous_status?: string;
  new_status: string;
  changed_by_name?: string;
  changed_at: string;
  notes?: string;
}

export interface ResponseTask {
  id: string;
  incident_id: string;
  title: string;
  assigned_role: string;
  status: 'Pending' | 'Approved' | 'In Progress' | 'Completed' | 'Rejected';
  recommended_action: string;
  created_at: string;
  completed_at?: string;
}

export interface Incident {
  id: string;
  reporter_id: string;
  incident_type: 'landslide' | 'flood' | 'road blockage' | 'bridge damage' | 'accident' | 'heavy rainfall' | 'other' | string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical' | string;
  description?: string;
  longitude: number;
  latitude: number;
  photo_url?: string;
  status: 'REPORTED' | 'VERIFICATION_PENDING' | 'VERIFIED' | 'RESPONSE_ASSIGNED' | 'IN_PROGRESS' | 'PARTIALLY_RESTORED' | 'RESTORED' | 'CLOSED' | string;
  created_at: string;
  resolved_at?: string;
  est_resolution_min_hours?: number;
  est_resolution_max_hours?: number;
  est_confidence?: string;
  actual_restoration_time?: string;
  next_update_due?: string;
  evidence_summary?: string;
  status_history?: IncidentStatusHistory[];
  response_tasks?: ResponseTask[];
}

export interface DisruptionSimulationResponse {
  simulation_label: string;
  disruption_type: string;
  severity: string;
  affected_roads_count: number;
  affected_roads: string[];
  affected_vehicles_count: number;
  critical_shipments_affected: number;
  districts_at_risk_count: number;
  districts_at_risk: string[];
  recommended_actions: string[];
  orchestration: any;
}

export interface EdgeDetail {
  edge_id: number;
  road_name: string;
  distance_km: number;
  speed_limit: number;
  condition: string;
  is_blocked: boolean;
  risk_score: number;
  coordinates: [number, number][]; // [lng, lat] GeoJSON array
}

export interface Node {
  id: number;
  name: string;
  longitude: number;
  latitude: number;
  node_type: string;
  state: string;
}


export interface RoutePathDetail {
  total_distance_km: number;
  estimated_time_mins: number;
  base_time_mins: number;
  delay_mins: number;
  average_risk: number;
  edges: EdgeDetail[];
  node_ids: number[];
  reasons: string[];
}

export interface RoutePlanResponse {
  primary_route: RoutePathDetail;
  alternative_route?: RoutePathDetail;
}

export interface Vehicle {
  id: string;
  license_plate: string;
  operator_name: string;
  phone_number: string;
  longitude?: number;
  latitude?: number;
  speed: number;
  status: 'Idle' | 'EnRoute' | 'Delayed' | 'Maintenance';
  last_ping: string;
}

export interface Shipment {
  id: string;
  cargo_type: 'medicines' | 'food' | 'agricultural produce' | 'construction materials' | 'other';
  quantity_kg: number;
  origin_node_id: number;
  destination_node_id: number;
  vehicle_id?: string;
  status: 'Pending' | 'In Transit' | 'Delayed' | 'Delivered';
  base_travel_time_mins: number;
  current_eta?: string;
  delay_minutes: number;
  route_path?: number[];
  risk_score: number;
}

export interface Alert {
  id: string;
  alert_type: string;
  message_en: string;
  message_hi: string;
  message_as?: string;
  message_bn?: string;
  message_mn?: string;
  severity: 'Info' | 'Warning' | 'Critical';
  longitude?: number;
  latitude?: number;
  is_active: boolean;
  created_at: string;
}

export interface DashboardStats {
  active_vehicles_count: number;
  accessible_routes_count: number;
  blocked_routes_count: number;
  active_incidents_count: number;
  delayed_shipments_count: number;
  recent_alerts: Alert[];
}

export interface DistrictConnectivity {
  id: number;
  name: string;
  state: string;
  connectivity_score: number;
}

export interface OfflineIncidentReport {
  id?: string;
  incident_type: string;
  severity: string;
  description: string;
  longitude: number;
  latitude: number;
  photo_base64?: string;
  timestamp: string;
}
