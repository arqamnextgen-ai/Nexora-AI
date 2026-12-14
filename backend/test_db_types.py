import os
import sys
import uuid
import json
import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Enum, Text, JSON,
    TypeDecorator, CHAR, create_engine
)
from sqlalchemy.orm import sessionmaker, declarative_base, relationship

Base = declarative_base()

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
                return uuid.UUID(str(value))
            return value

class JSONField(TypeDecorator):
    impl = JSON
    cache_ok = True
    def load_dialect_impl(self, dialect):
        if dialect.name == 'postgresql':
            from sqlalchemy.dialects.postgresql import JSONB
            return dialect.type_descriptor(JSONB())
        return dialect.type_descriptor(JSON())

class GeometryField(TypeDecorator):
    impl = Text
    cache_ok = True
    def load_dialect_impl(self, dialect):
        if dialect.name == 'postgresql':
            try:
                from geoalchemy2 import Geometry
                return dialect.type_descriptor(Geometry(geometry_type="GEOMETRY", srid=4326))
            except Exception:
                return dialect.type_descriptor(Text())
        return dialect.type_descriptor(Text())

class User(Base):
    __tablename__ = "users"
    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(String(50), default="User")
    language_preference = Column(String(5), default="en")

engine = create_engine("sqlite:///test_test.db")
Base.metadata.create_all(bind=engine)
Session = sessionmaker(bind=engine)
db = Session()
u = User(email="test@nexora.gov.in", password_hash="hash", full_name="Test", role="Admin")
db.add(u)
db.commit()
fetched = db.query(User).filter_by(email="test@nexora.gov.in").first()
print("Successfully created and queried user:", fetched.id, fetched.email, fetched.role)
db.close()
if os.path.exists("test_test.db"):
    os.remove("test_test.db")
