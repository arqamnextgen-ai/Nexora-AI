import datetime
import uuid
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Enum, Text, JSON,
    TypeDecorator, CHAR
)
from sqlalchemy.orm import relationship
from app.database import Base, IS_SQLITE

class GUID(TypeDecorator):
    """Platform-independent GUID type.
    Uses PostgreSQL's UUID type, otherwise uses CHAR(36), storing as stringified hex values.
    """
    impl = CHAR
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == 'postgresql':
            from sqlalchemy.dialects.postgresql import UUID as pg_UUID
            return dialect.type_descriptor(pg_UUID(as_uuid=True))
        else:
            return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        elif dialect.name == 'postgresql':
            return str(value)
        else:
            if not isinstance(value, uuid.UUID):
                return str(uuid.UUID(str(value)))
            else:
                return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        else:
            if not isinstance(value, uuid.UUID):
                try:
                    return uuid.UUID(str(value))
                except Exception:
                    return str(value)
            return value

class JSONField(TypeDecorator):
    """Platform-independent JSON type. Uses JSONB in Postgres, JSON in SQLite."""
    impl = JSON
    cache_ok = True
    def load_dialect_impl(self, dialect):
        if dialect.name == 'postgresql':
            from sqlalchemy.dialects.postgresql import JSONB
            return dialect.type_descriptor(JSONB())
        return dialect.type_descriptor(JSON())

class GeometryField(TypeDecorator):
    """Platform-independent Geometry type. Uses GeoAlchemy2 in Postgres, Text/String in SQLite."""
    impl = Text
    cache_ok = True
    def __init__(self, geometry_type="GEOMETRY", srid=4326, **kwargs):
        self.geometry_type = geometry_type
        self.srid = srid
        super().__init__(**kwargs)

    def load_dialect_impl(self, dialect):
        if dialect.name == 'postgresql':
            try:
                from geoalchemy2 import Geometry
                return dialect.type_descriptor(Geometry(geometry_type=self.geometry_type, srid=self.srid))
            except Exception:
                return dialect.type_descriptor(Text())
        return dialect.type_descriptor(Text())


# Valid roles: Admin, Control Room Officer, Field Officer, Logistics Operator, User

class User(Base):
    __tablename__ = "users"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(String(50), default="User")  # Admin | Control Room Officer | Field Officer | Logistics Operator | User
    language_preference = Column(String(5), default="en")  # en, hi, as, bn, mn
    
    incidents = relationship("Incident", foreign_keys="[Incident.reporter_id]", back_populates="reporter")
    citizen_reports = relationship("CitizenReport", foreign_keys="[CitizenReport.reporter_id]", back_populates="reporter")


class CitizenReport(Base):
    """Citizen/public user complaint and logistics disruption reports."""
    __tablename__ = "citizen_reports"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    complaint_ref = Column(String(20), unique=True, nullable=False, index=True)  # e.g. NR-2026-00001
    reporter_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    
    # Category of the report
    category = Column(String(100), nullable=False)  # Road blockage, Supply shortage, etc.
    description = Column(Text, nullable=False)
    
    # Location
    location_text = Column(String(255), nullable=True)
    longitude = Column(Float, nullable=True, default=91.8000)
    latitude = Column(Float, nullable=True, default=25.8000)
    
    photo_url = Column(String(512), nullable=True)
    
    # Lifecycle: SUBMITTED -> UNDER_REVIEW -> VERIFIED -> RESPONSE_ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
    status = Column(String(30), default="SUBMITTED")
    
    # Admin notes
    admin_notes = Column(Text, nullable=True)
    reviewed_by_id = Column(GUID(), ForeignKey("users.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="citizen_reports")
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])


class District(Base):
    __tablename__ = "districts"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    state = Column(String(50), nullable=False)
    geom = Column(GeometryField(geometry_type="POLYGON", srid=4326), nullable=True)
    connectivity_score = Column(Float, default=100.0)


class Node(Base):
    __tablename__ = "nodes"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    geom = Column(GeometryField(geometry_type="POINT", srid=4326), nullable=True)
    is_hub = Column(Boolean, default=False)
    
    # Relationships for edges starting/ending here
    outgoing_edges = relationship("Edge", foreign_keys="[Edge.source_node_id]", back_populates="source_node")
    incoming_edges = relationship("Edge", foreign_keys="[Edge.target_node_id]", back_populates="target_node")


class Edge(Base):
    __tablename__ = "edges"
    
    id = Column(Integer, primary_key=True, index=True)
    source_node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    target_node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    geom = Column(GeometryField(geometry_type="LINESTRING", srid=4326), nullable=True)
    road_name = Column(String(100), nullable=False)
    base_distance_km = Column(Float, nullable=False)
    base_speed_limit = Column(Float, nullable=False)
    road_condition = Column(String(50), default="Good")  # Excellent, Good, Fair, Poor, Severely Damaged
    terrain_difficulty = Column(Float, default=1.0)      # 1.0 to 5.0
    landslide_history_count = Column(Integer, default=0)
    flood_history_count = Column(Integer, default=0)
    risk_score = Column(Float, default=0.0)              # Disruption probability (ML prediction)
    is_blocked = Column(Boolean, default=False)
    
    source_node = relationship("Node", foreign_keys=[source_node_id], back_populates="outgoing_edges")
    target_node = relationship("Node", foreign_keys=[target_node_id], back_populates="incoming_edges")


class IncidentStatusHistory(Base):
    __tablename__ = "incident_status_history"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    incident_id = Column(GUID(), ForeignKey("incidents.id"), nullable=False)
    previous_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    changed_by_id = Column(GUID(), ForeignKey("users.id"), nullable=True)
    changed_by_name = Column(String(100), nullable=True)
    changed_at = Column(DateTime, default=datetime.datetime.utcnow)
    notes = Column(Text, nullable=True)
    
    incident = relationship("Incident", back_populates="status_history")
    changed_by = relationship("User", foreign_keys=[changed_by_id])


class ResponseTask(Base):
    __tablename__ = "response_tasks"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    incident_id = Column(GUID(), ForeignKey("incidents.id"), nullable=False)
    title = Column(String(255), nullable=False)
    assigned_role = Column(String(50), nullable=False)  # Control Room Officer, Field Officer, Logistics Operator
    status = Column(String(30), default="Pending")      # Pending, Approved, In Progress, Completed, Rejected
    recommended_action = Column(Text, nullable=False)
    approved_by_id = Column(GUID(), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    incident = relationship("Incident", back_populates="response_tasks")
    approved_by = relationship("User", foreign_keys=[approved_by_id])


class Incident(Base):
    __tablename__ = "incidents"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    reporter_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    incident_type = Column(String(50), nullable=False)  # landslide, flood, road blockage, bridge damage, accident, heavy rainfall, other
    severity = Column(String(20), default="Medium")      # Low, Medium, High, Critical
    description = Column(Text, nullable=True)
    geom = Column(GeometryField(geometry_type="POINT", srid=4326), nullable=True)
    photo_url = Column(String(512), nullable=True)
    status = Column(String(30), default="REPORTED")     # REPORTED, VERIFICATION_PENDING, VERIFIED, RESPONSE_ASSIGNED, IN_PROGRESS, PARTIALLY_RESTORED, RESTORED, CLOSED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    
    # Estimation & Lifecycle Fields
    est_resolution_min_hours = Column(Float, nullable=True)
    est_resolution_max_hours = Column(Float, nullable=True)
    est_confidence = Column(String(20), default="MEDIUM")
    actual_restoration_time = Column(DateTime, nullable=True)
    next_update_due = Column(DateTime, nullable=True)
    verified_by_id = Column(GUID(), ForeignKey("users.id"), nullable=True)
    evidence_summary = Column(Text, nullable=True)
    
    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="incidents")
    verified_by = relationship("User", foreign_keys=[verified_by_id])
    status_history = relationship("IncidentStatusHistory", back_populates="incident", cascade="all, delete-orphan")
    response_tasks = relationship("ResponseTask", back_populates="incident", cascade="all, delete-orphan")


class Vehicle(Base):
    __tablename__ = "vehicles"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    license_plate = Column(String(20), unique=True, nullable=False)
    operator_name = Column(String(100), nullable=False)
    phone_number = Column(String(15), nullable=False)
    current_geom = Column(GeometryField(geometry_type="POINT", srid=4326), nullable=True)
    speed = Column(Float, default=0.0)
    status = Column(String(30), default="Idle")          # Idle, EnRoute, Delayed, Maintenance
    last_ping = Column(DateTime, default=datetime.datetime.utcnow)
    
    shipments = relationship("Shipment", back_populates="vehicle")


class Shipment(Base):
    __tablename__ = "shipments"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    cargo_type = Column(String(50), nullable=False)      # medicines, food, agricultural produce, construction materials, other
    quantity_kg = Column(Float, nullable=False)
    origin_node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    destination_node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    vehicle_id = Column(GUID(), ForeignKey("vehicles.id"), nullable=True)
    status = Column(String(30), default="Pending")       # Pending, In Transit, Delayed, Delivered
    base_travel_time_mins = Column(Integer, default=0)
    current_eta = Column(DateTime, nullable=True)
    delay_minutes = Column(Integer, default=0)
    route_path = Column(JSONField(), nullable=True)      # List of node IDs representing route
    risk_score = Column(Float, default=0.0)
    
    vehicle = relationship("Vehicle", back_populates="shipments")
    origin_node = relationship("Node", foreign_keys=[origin_node_id])
    destination_node = relationship("Node", foreign_keys=[destination_node_id])


class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    alert_type = Column(String(50), nullable=False)       # road blockage, high disruption probability, delayed shipment, etc.
    message_en = Column(Text, nullable=False)
    message_hi = Column(Text, nullable=False)
    message_as = Column(Text, nullable=True)
    message_bn = Column(Text, nullable=True)
    message_mn = Column(Text, nullable=True)
    severity = Column(String(20), default="Info")         # Info, Warning, Critical
    geom = Column(GeometryField(geometry_type="POINT", srid=4326), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
