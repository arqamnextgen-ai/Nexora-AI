import re
from pydantic import BaseModel, EmailStr, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

# --- Authentication Schemas ---
VALID_ROLES = {"Admin", "Control Room Officer", "Field Officer", "Logistics Operator", "User"}

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str
    language_preference: str = "en"

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        name = v.strip() if v else ""
        if len(name) < 2:
            raise ValueError("Name must be at least 2 characters long.")
        if any(char.isdigit() for char in name):
            raise ValueError("Invalid name: Numbers (e.g. 1234) are not allowed in names. Name must contain alphabetic letters only.")
        if not re.match(r"^[a-zA-Z\s]+$", name):
            raise ValueError("Invalid name: Special characters are not allowed. Name must contain alphabetic letters only.")
        letters = re.findall(r"[a-zA-Z]", name)
        if len(letters) < 2:
            raise ValueError("Invalid name: Please enter a valid name with at least 2 alphabetic letters.")
        if re.search(r"(.)\1{2,}", name, re.IGNORECASE):
            raise ValueError("Invalid name: A single letter cannot be repeated continuously (e.g. 'aaa'). Please enter a valid name.")
        unique_letters = {c.lower() for c in letters}
        if len(unique_letters) < 2:
            raise ValueError("Invalid name: Name cannot consist of only one repeated letter. Please enter a valid full name.")
        return name

class UserCreate(UserBase):
    password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        has_letter = bool(re.search(r"[a-zA-Z]", v))
        has_digit = bool(re.search(r"\d", v))
        if not (has_letter and has_digit):
            raise ValueError("Password must contain both alphabets (letters) and numbers.")
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(UserBase):
    id: uuid.UUID
    
    class Config:
        from_attributes = True

class AdminUserOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    role: str
    language_preference: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str  # Role included in login response for immediate client-side routing

class TokenData(BaseModel):
    email: Optional[str] = None


# --- Incident & Lifecycle Schemas ---
class IncidentBase(BaseModel):
    incident_type: str
    severity: str
    description: Optional[str] = None
    longitude: float
    latitude: float

class IncidentCreate(IncidentBase):
    pass

class IncidentStatusHistoryOut(BaseModel):
    id: uuid.UUID
    incident_id: uuid.UUID
    previous_status: Optional[str] = None
    new_status: str
    changed_by_name: Optional[str] = None
    changed_at: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class ResponseTaskOut(BaseModel):
    id: uuid.UUID
    incident_id: uuid.UUID
    title: str
    assigned_role: str
    status: str
    recommended_action: str
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ResponseTaskApproval(BaseModel):
    approved: bool
    notes: Optional[str] = None

class IncidentStatusUpdate(BaseModel):
    new_status: str  # REPORTED, VERIFICATION_PENDING, VERIFIED, RESPONSE_ASSIGNED, IN_PROGRESS, PARTIALLY_RESTORED, RESTORED, CLOSED
    notes: Optional[str] = None
    est_resolution_min_hours: Optional[float] = None
    est_resolution_max_hours: Optional[float] = None

class IncidentOut(IncidentBase):
    id: uuid.UUID
    reporter_id: uuid.UUID
    status: str
    photo_url: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
    est_resolution_min_hours: Optional[float] = None
    est_resolution_max_hours: Optional[float] = None
    est_confidence: Optional[str] = "MEDIUM"
    actual_restoration_time: Optional[datetime] = None
    next_update_due: Optional[datetime] = None
    evidence_summary: Optional[str] = None
    status_history: List[IncidentStatusHistoryOut] = []
    response_tasks: List[ResponseTaskOut] = []

    class Config:
        from_attributes = True


# --- Citizen Report Schemas ---
CITIZEN_REPORT_CATEGORIES = [
    "Road Blockage",
    "Supply Delivery Issue",
    "Transport Disruption",
    "Damaged Road",
    "Flood-Related Disruption",
    "Landslide-Related Disruption",
    "Essential Supply Shortage",
    "Bridge Damage",
    "Other Logistics Issue",
]

class CitizenReportCreate(BaseModel):
    category: str
    description: str
    location_text: Optional[str] = None
    longitude: Optional[float] = None
    latitude: Optional[float] = None
    photo_url: Optional[str] = None

class CitizenReportStatusUpdate(BaseModel):
    new_status: str  # SUBMITTED, UNDER_REVIEW, VERIFIED, RESPONSE_ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED
    admin_notes: Optional[str] = None

class CitizenReportOut(BaseModel):
    id: uuid.UUID
    complaint_ref: str
    reporter_id: uuid.UUID
    category: str
    description: str
    location_text: Optional[str] = None
    longitude: Optional[float] = None
    latitude: Optional[float] = None
    status: str
    admin_notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- Route Schemas ---
class RoutePlanRequest(BaseModel):
    origin_node_id: int
    destination_node_id: int
    cargo_type: str

class EdgeDetail(BaseModel):
    edge_id: int
    road_name: str
    distance_km: float
    speed_limit: float
    condition: str
    is_blocked: bool
    risk_score: float
    coordinates: List[List[float]] # GeoJSON coordinate array [[lng, lat], ...]

class RoutePathDetail(BaseModel):
    total_distance_km: float
    estimated_time_mins: int
    base_time_mins: int
    delay_mins: int
    average_risk: float
    edges: List[EdgeDetail]
    node_ids: List[int]
    reasons: List[str]

class RoutePlanResponse(BaseModel):
    primary_route: RoutePathDetail
    alternative_route: Optional[RoutePathDetail] = None


# --- Vehicle & Trip Schemas ---
class VehicleBase(BaseModel):
    license_plate: str
    operator_name: str
    phone_number: str

class VehicleCreate(VehicleBase):
    cargo_type: Optional[str] = None
    quantity_kg: Optional[float] = None
    origin_node_id: Optional[int] = None
    destination_node_id: Optional[int] = None

class VehicleApprovalUpdate(BaseModel):
    status: str  # Approved, Rejected, Idle, etc.

class VehicleOut(VehicleBase):
    id: uuid.UUID
    longitude: Optional[float] = None
    latitude: Optional[float] = None
    speed: float
    status: str
    last_ping: datetime

    class Config:
        from_attributes = True

class TripStartRequest(BaseModel):
    destination_node_id: int
    origin_node_id: Optional[int] = None
    cargo_type: Optional[str] = "medicines"
    cargo_name: Optional[str] = None
    speed_kmh: Optional[float] = 42.0

class TripRerouteRequest(BaseModel):
    alternative_node_ids: Optional[List[int]] = None
    reason: Optional[str] = "Bypassing active landslide ahead"

class TripTelemetryUpdate(BaseModel):
    longitude: float
    latitude: float
    speed: float
    progress_percent: Optional[float] = None
    status: Optional[str] = "EnRoute"

class CrowdsourceIncidentCreate(BaseModel):
    incident_type: str  # landslide, flood, road blockage, accident, road damage, severe weather, network issue, other
    severity: str       # Low, Medium, High, Critical
    description: str
    location_text: Optional[str] = None
    longitude: float
    latitude: float
    photo_url: Optional[str] = None


# --- Shipment Schemas ---
class ShipmentCreate(BaseModel):
    cargo_type: str
    quantity_kg: float
    origin_node_id: int
    destination_node_id: int
    vehicle_id: Optional[uuid.UUID] = None

class ShipmentOut(BaseModel):
    id: uuid.UUID
    cargo_type: str
    quantity_kg: float
    origin_node_id: int
    destination_node_id: int
    vehicle_id: Optional[uuid.UUID] = None
    status: str
    base_travel_time_mins: int
    current_eta: Optional[datetime] = None
    delay_minutes: int
    route_path: Optional[List[int]] = None
    risk_score: float

    class Config:
        from_attributes = True


# --- Alert Schemas ---
class AlertOut(BaseModel):
    id: uuid.UUID
    alert_type: str
    message_en: str
    message_hi: str
    message_as: Optional[str] = None
    message_bn: Optional[str] = None
    message_mn: Optional[str] = None
    severity: str
    longitude: Optional[float] = None
    latitude: Optional[float] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Dashboard Schemas ---
class DashboardStats(BaseModel):
    active_vehicles_count: int
    accessible_routes_count: int
    blocked_routes_count: int
    active_incidents_count: int
    delayed_shipments_count: int
    recent_alerts: List[AlertOut]

class AdminDashboardStats(BaseModel):
    total_users: int
    users_by_role: Dict[str, int]
    active_incidents_count: int
    active_alerts_count: int
    blocked_routes_count: int
    active_vehicles_count: int
    delayed_shipments_count: int
    pending_citizen_reports: int
    recent_alerts: List[AlertOut]

class FieldDashboardStats(BaseModel):
    my_incidents_count: int
    my_pending_tasks: int
    recent_alerts: List[AlertOut]

class LogisticsDashboardStats(BaseModel):
    active_shipments_count: int
    critical_shipments_count: int
    delayed_shipments_count: int
    idle_vehicles_count: int
    en_route_vehicles_count: int
    blocked_routes_count: int
    recent_alerts: List[AlertOut]

class DistrictConnectivity(BaseModel):
    id: int
    name: str
    state: str
    connectivity_score: float


# --- AI Assistant & Simulation Schemas ---
class ChatRequest(BaseModel):
    message: str
    language: Optional[str] = "en"

class ChatResponse(BaseModel):
    reply: str
    response_text: Optional[str] = None
    action: Optional[str] = None
    target_type: Optional[str] = None
    target_id: Optional[Any] = None
    data: Optional[Dict[str, Any]] = None
    confirmation_required: bool = False
    confirmation_prompt: Optional[str] = None
    sensitive_action: Optional[str] = None
    language: Optional[str] = "en"

class DisruptionSimulationRequest(BaseModel):
    disruption_type: str  # Landslide, Flood, Heavy Rainfall, Road Closure
    severity: str        # High, Critical
    target_corridor_name: Optional[str] = "Tezpur-Tawang Highway (NH-13)"
    longitude: Optional[float] = 91.8000
    latitude: Optional[float] = 25.8000

class DisruptionSimulationResponse(BaseModel):
    simulation_label: str = "SIMULATION"
    disruption_type: str
    severity: str
    target_corridor_name: Optional[str] = "Tezpur-Tawang Highway (NH-13)"
    affected_roads_count: int
    affected_roads: List[str]
    affected_vehicles_count: int
    critical_shipments_affected: int
    districts_at_risk_count: int
    districts_at_risk: List[str]
    before_metrics: Dict[str, Any] = {}
    after_metrics: Dict[str, Any] = {}
    recommended_actions: List[str]
    orchestration: Dict[str, Any]
