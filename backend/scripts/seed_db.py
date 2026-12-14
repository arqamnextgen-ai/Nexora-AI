import sys
import os
import uuid
import datetime
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Add backend directory to sys.path so we can import config & app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import settings
from app.database import Base, engine, SessionLocal
from app.models import User, District, Node, Edge, Incident, Vehicle, Shipment, Alert, CitizenReport
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def seed_database():
    print("Connecting to DB at:", settings.DATABASE_URL)
    
    # 1. Enable PostGIS Extension if supported
    try:
        with engine.connect() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
            conn.commit()
    except Exception:
        pass
        
    # 2. Create tables
    print("Creating all tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Ensure all 5 demo users exist
        demo_users = [
            ("admin@nexora.gov.in", "nexora_admin_pass", "Rajesh Sharma", "Admin", "en"),
            ("control@nexora.gov.in", "nexora_control_pass", "Amina Gogoi", "Control Room Officer", "en"),
            ("field@nexora.gov.in", "nexora_field_pass", "Tenzing Namgyal", "Field Officer", "hi"),
            ("operator@nexora.gov.in", "nexora_operator_pass", "Vikram Singh", "Logistics Operator", "en"),
            ("user@nexora.gov.in", "nexora_user_pass", "Priya Devi", "User", "en"),
        ]
        for email, passw, name, role, lang in demo_users:
            u = db.query(User).filter_by(email=email).first()
            if not u:
                db.add(User(
                    email=email,
                    password_hash=get_password_hash(passw),
                    full_name=name,
                    role=role,
                    language_preference=lang
                ))
            else:
                u.password_hash = get_password_hash(passw)
                u.role = role
                u.full_name = name
        db.commit()

        # Check if rest of data already seeded to avoid duplicates
        if db.query(District).first() is not None:
            print("District and routing data already seeded. Users ensured.")
            return

        print("Seeding Nodes (Intersections & Hubs)...")

        # 4. Seed Nodes (Longitude, Latitude format for WKT)
        nodes_dict = {
            1: Node(id=1, name="Guwahati Hub", geom="POINT(91.7362 26.1445)", is_hub=True),
            2: Node(id=2, name="Shillong Point", geom="POINT(91.8833 25.5788)", is_hub=False),
            3: Node(id=3, name="Tawang Depot", geom="POINT(91.8594 27.5856)", is_hub=True),
            4: Node(id=4, name="Itanagar Hub", geom="POINT(93.6053 27.0844)", is_hub=True),
            5: Node(id=5, name="Imphal Hub", geom="POINT(93.9368 24.8170)", is_hub=True),
            6: Node(id=6, name="Kohima Point", geom="POINT(94.1086 25.6751)", is_hub=False),
            7: Node(id=7, name="Aizawl Depot", geom="POINT(92.7176 23.7271)", is_hub=True),
            8: Node(id=8, name="Agartala Depot", geom="POINT(91.2868 23.8315)", is_hub=True),
            9: Node(id=9, name="Gangtok Point", geom="POINT(88.6138 27.3314)", is_hub=False),
            10: Node(id=10, name="Silchar Junction", geom="POINT(92.7789 24.8333)", is_hub=False),
            11: Node(id=11, name="Tezpur Junction", geom="POINT(92.7926 26.6528)", is_hub=False),
            12: Node(id=12, name="Dibrugarh Hub", geom="POINT(94.9120 27.4728)", is_hub=True),
        }
        db.add_all(nodes_dict.values())
        db.commit()

        print("Seeding Districts...")
        # 5. Seed Districts (Approximated 4-point bounding box polygons)
        districts = [
            District(id=1, name="Kamrup Metropolitan", state="Assam", geom="POLYGON((91.6 26.0, 91.9 26.0, 91.9 26.3, 91.6 26.3, 91.6 26.0))", connectivity_score=94.5),
            District(id=2, name="East Khasi Hills", state="Meghalaya", geom="POLYGON((91.7 25.4, 92.0 25.4, 92.0 25.7, 91.7 25.7, 91.7 25.4))", connectivity_score=88.0),
            District(id=3, name="Tawang", state="Arunachal Pradesh", geom="POLYGON((91.6 27.4, 92.0 27.4, 92.0 27.8, 91.6 27.8, 91.6 27.4))", connectivity_score=62.0),
            District(id=4, name="Papum Pare", state="Arunachal Pradesh", geom="POLYGON((93.4 26.9, 93.8 26.9, 93.8 27.3, 93.4 27.3, 93.4 26.9))", connectivity_score=90.0),
            District(id=5, name="Imphal West", state="Manipur", geom="POLYGON((93.7 24.6, 94.1 24.6, 94.1 25.0, 93.7 25.0, 93.7 24.6))", connectivity_score=75.0),
            District(id=6, name="Kohima", state="Nagaland", geom="POLYGON((93.9 25.5, 94.3 25.5, 94.3 25.9, 93.9 25.9, 93.9 25.5))", connectivity_score=81.0),
            District(id=7, name="Aizawl", state="Mizoram", geom="POLYGON((92.5 23.5, 92.9 23.5, 92.9 23.9, 92.5 23.9, 92.5 23.5))", connectivity_score=92.0),
            District(id=8, name="West Tripura", state="Tripura", geom="POLYGON((91.1 23.6, 91.5 23.6, 91.5 24.0, 91.1 24.0, 91.1 23.6))", connectivity_score=96.0),
            District(id=9, name="East Sikkim", state="Sikkim", geom="POLYGON((88.4 27.1, 88.8 27.1, 88.8 27.5, 88.4 27.5, 88.4 27.1))", connectivity_score=70.0),
            District(id=10, name="Cachar", state="Assam", geom="POLYGON((92.6 24.6, 92.9 24.6, 92.9 25.0, 92.6 25.0, 92.6 24.6))", connectivity_score=85.0),
        ]
        db.add_all(districts)
        db.commit()

        print("Seeding Edges (Highways)...")
        # 6. Seed Edges
        # We define bidirectional connections explicitly.
        edges_data = [
            # Guwahati - Shillong (NH-6)
            (1, 2, "Guwahati-Shillong Highway (NH-6)", 100.0, 60.0, "Good", 2.2, 5, 2, 0.12, False, "LINESTRING(91.7362 26.1445, 91.8833 25.5788)"),
            (2, 1, "Shillong-Guwahati Highway (NH-6)", 100.0, 60.0, "Good", 2.2, 5, 2, 0.12, False, "LINESTRING(91.8833 25.5788, 91.7362 26.1445)"),
            
            # Guwahati - Tezpur (NH-27)
            (1, 11, "Guwahati-Tezpur Expressway (NH-27)", 180.0, 80.0, "Excellent", 1.2, 1, 3, 0.05, False, "LINESTRING(91.7362 26.1445, 92.7926 26.6528)"),
            (11, 1, "Tezpur-Guwahati Expressway (NH-27)", 180.0, 80.0, "Excellent", 1.2, 1, 3, 0.05, False, "LINESTRING(92.7926 26.6528, 91.7362 26.1445)"),
            
            # Tezpur - Itanagar (NH-15)
            (11, 4, "Tezpur-Itanagar Road (NH-15)", 150.0, 70.0, "Good", 1.8, 3, 1, 0.08, False, "LINESTRING(92.7926 26.6528, 93.6053 27.0844)"),
            (4, 11, "Itanagar-Tezpur Road (NH-15)", 150.0, 70.0, "Good", 1.8, 3, 1, 0.08, False, "LINESTRING(93.6053 27.0844, 92.7926 26.6528)"),
            
            # Tezpur - Dibrugarh (NH-15)
            (11, 12, "Tezpur-Dibrugarh Highway (NH-15)", 300.0, 70.0, "Fair", 1.5, 4, 8, 0.15, False, "LINESTRING(92.7926 26.6528, 94.9120 27.4728)"),
            (12, 11, "Dibrugarh-Tezpur Highway (NH-15)", 300.0, 70.0, "Fair", 1.5, 4, 8, 0.15, False, "LINESTRING(94.9120 27.4728, 92.7926 26.6528)"),
            
            # Guwahati - Silchar (NH-6 / NH-27)
            (1, 10, "Guwahati-Silchar Corridor (NH-6)", 340.0, 50.0, "Fair", 3.5, 8, 6, 0.28, False, "LINESTRING(91.7362 26.1445, 92.7789 24.8333)"),
            (10, 1, "Silchar-Guwahati Corridor (NH-6)", 340.0, 50.0, "Fair", 3.5, 8, 6, 0.28, False, "LINESTRING(92.7789 24.8333, 91.7362 26.1445)"),
            
            # Silchar - Imphal (NH-37) - Prone to roadblocks
            (10, 5, "Silchar-Imphal Highway (NH-37)", 260.0, 45.0, "Poor", 4.0, 12, 5, 0.45, False, "LINESTRING(92.7789 24.8333, 93.9368 24.8170)"),
            (5, 10, "Imphal-Silchar Highway (NH-37)", 260.0, 45.0, "Poor", 4.0, 12, 5, 0.45, False, "LINESTRING(93.9368 24.8170, 92.7789 24.8333)"),
            
            # Silchar - Aizawl (NH-6)
            (10, 7, "Silchar-Aizawl Link (NH-6)", 180.0, 40.0, "Fair", 3.0, 7, 3, 0.20, False, "LINESTRING(92.7789 24.8333, 92.7176 23.7271)"),
            (7, 10, "Aizawl-Silchar Link (NH-6)", 180.0, 40.0, "Fair", 3.0, 7, 3, 0.20, False, "LINESTRING(92.7176 23.7271, 92.7789 24.8333)"),
            
            # Silchar - Agartala (NH-8)
            (10, 8, "Silchar-Agartala Road (NH-8)", 250.0, 55.0, "Good", 2.0, 3, 4, 0.10, False, "LINESTRING(92.7789 24.8333, 91.2868 23.8315)"),
            (8, 10, "Agartala-Silchar Road (NH-8)", 250.0, 55.0, "Good", 2.0, 3, 4, 0.10, False, "LINESTRING(91.2868 23.8315, 92.7789 24.8333)"),
            
            # Imphal - Kohima (NH-2)
            (5, 6, "Imphal-Kohima Highway (NH-2)", 140.0, 50.0, "Fair", 2.8, 6, 2, 0.18, False, "LINESTRING(93.9368 24.8170, 94.1086 25.6751)"),
            (6, 5, "Kohima-Imphal Highway (NH-2)", 140.0, 50.0, "Fair", 2.8, 6, 2, 0.18, False, "LINESTRING(94.1086 25.6751, 93.9368 24.8170)"),
            
            # Kohima - Dibrugarh (NH-2)
            (6, 12, "Kohima-Dibrugarh Road (NH-2)", 260.0, 55.0, "Good", 2.5, 4, 3, 0.12, False, "LINESTRING(94.1086 25.6751, 94.9120 27.4728)"),
            (12, 6, "Dibrugarh-Kohima Road (NH-2)", 260.0, 55.0, "Good", 2.5, 4, 3, 0.12, False, "LINESTRING(94.9120 27.4728, 94.1086 25.6751)"),
            
            # Tezpur - Tawang (NH-13) - Extreme mountain road, highly landslide prone
            (11, 3, "Tezpur-Tawang Mountain Road (NH-13)", 320.0, 30.0, "Poor", 5.0, 22, 4, 0.65, False, "LINESTRING(92.7926 26.6528, 91.8594 27.5856)"),
            (3, 11, "Tawang-Tezpur Mountain Road (NH-13)", 320.0, 30.0, "Poor", 5.0, 22, 4, 0.65, False, "LINESTRING(91.8594 27.5856, 92.7926 26.6528)"),
            
            # Guwahati - Gangtok Corridor (NH-27 / NH-10)
            (1, 9, "Guwahati-Gangtok Route (NH-27/10)", 580.0, 65.0, "Good", 3.0, 11, 10, 0.22, False, "LINESTRING(91.7362 26.1445, 88.6138 27.3314)"),
            (9, 1, "Gangtok-Guwahati Route (NH-10/27)", 580.0, 65.0, "Good", 3.0, 11, 10, 0.22, False, "LINESTRING(88.6138 27.3314, 91.7362 26.1445)"),
        ]
        
        edges = []
        for s_id, t_id, road_name, dist, speed, cond, diff, land, flood, risk, blocked, wkt in edges_data:
            edges.append(
                Edge(
                    source_node_id=s_id,
                    target_node_id=t_id,
                    road_name=road_name,
                    base_distance_km=dist,
                    base_speed_limit=speed,
                    road_condition=cond,
                    terrain_difficulty=diff,
                    landslide_history_count=land,
                    flood_history_count=flood,
                    risk_score=risk,
                    is_blocked=blocked,
                    geom=wkt
                )
            )
        db.add_all(edges)
        db.commit()

        print("Seeding Active Incidents...")
        # 7. Seed Active Incidents
        # Link to reporter user (Admin user)
        admin_user = db.query(User).filter_by(email="admin@nexora.gov.in").first()
        incidents = [
            Incident(
                id=uuid.uuid4(),
                reporter_id=admin_user.id,
                incident_type="landslide",
                severity="Critical",
                description="Massive landslide blocking NH-13 near Sela Pass. Highly inaccessible. Clear-out crews dispatched but weather hindering recovery.",
                geom="POINT(92.1 27.2)", # Close to Tezpur-Tawang route
                status="Active",
                created_at=datetime.datetime.utcnow() - datetime.timedelta(hours=6)
            ),
            Incident(
                id=uuid.uuid4(),
                reporter_id=admin_user.id,
                incident_type="flood",
                severity="High",
                description="River Brahmaputra water overflow near Tezpur-Guwahati corridor. Water logged up to 1.5 feet on highway NH-27. Heavy trucks cautioned.",
                geom="POINT(92.2 26.3)", 
                status="Active",
                created_at=datetime.datetime.utcnow() - datetime.timedelta(hours=2)
            ),
        ]
        db.add_all(incidents)
        
        # Apply blockage to Sela Pass Road (Tezpur to Tawang and vice versa)
        sela_roads = db.query(Edge).filter(Edge.road_name.like("%Tawang%")).all()
        for road in sela_roads:
            road.is_blocked = True
            road.risk_score = 0.95
        
        db.commit()

        print("Seeding Vehicles...")
        # 8. Seed Vehicles
        vehicles = [
            Vehicle(
                id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
                license_plate="AS-01-DD-4502",
                operator_name="Devajit Phukan",
                phone_number="+91-9435012345",
                current_geom="POINT(91.7362 26.1445)", # Guwahati
                speed=0.0,
                status="Idle",
                last_ping=datetime.datetime.utcnow()
            ),
            Vehicle(
                id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
                license_plate="ML-05-C-8819",
                operator_name="Banbhalang Kharshiing",
                phone_number="+91-9863098765",
                current_geom="POINT(91.8000 25.8000)", # Midway Guwahati-Shillong
                speed=42.5,
                status="EnRoute",
                last_ping=datetime.datetime.utcnow()
            ),
            Vehicle(
                id=uuid.UUID("33333333-3333-3333-3333-333333333333"),
                license_plate="NL-01-H-2311",
                operator_name="Kethosituo Angami",
                phone_number="+91-8974011223",
                current_geom="POINT(92.7789 24.8333)", # Silchar
                speed=0.0,
                status="Idle",
                last_ping=datetime.datetime.utcnow()
            )
        ]
        db.add_all(vehicles)
        db.commit()

        print("Seeding Essential Shipments...")
        # 9. Seed Shipments
        shipments = [
            Shipment(
                id=uuid.uuid4(),
                cargo_type="medicines",
                quantity_kg=250.0,
                origin_node_id=1, # Guwahati
                destination_node_id=2, # Shillong
                vehicle_id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
                status="In Transit",
                base_travel_time_mins=100,
                current_eta=datetime.datetime.utcnow() + datetime.timedelta(minutes=45),
                delay_minutes=5,
                route_path=[1, 2],
                risk_score=0.12
            ),
            Shipment(
                id=uuid.uuid4(),
                cargo_type="food",
                quantity_kg=5000.0,
                origin_node_id=1, # Guwahati
                destination_node_id=3, # Tawang
                vehicle_id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
                status="Pending",
                base_travel_time_mins=640,
                current_eta=None,
                delay_minutes=0,
                route_path=[1, 11, 3],
                risk_score=0.85
            ),
        ]
        db.add_all(shipments)

        print("Seeding Alerts...")
        # 10. Seed Alerts
        alerts = [
            Alert(
                id=uuid.uuid4(),
                alert_type="road blockage",
                message_en="CRITICAL: Sela Pass highway (NH-13) is closed due to a massive landslide. Tawang is temporarily cut off by road.",
                message_hi="गंभीर: सेला दर्रा राजमार्ग (NH-13) भारी भूस्खलन के कारण बंद है। तवांग सड़क मार्ग से अस्थायी रूप से कट गया है।",
                message_as="গুৰুত্বপূৰ্ণ: চেলা পাছ ঘাইপথ (NH-13) ভূমিস্খলনৰ বাবে বন্ধ হৈ আছে। টাৱাং সাময়িকভাৱে বিচ্ছিন্ন হৈ পৰিছে।",
                severity="Critical",
                geom="POINT(92.1 27.2)",
                is_active=True
            ),
            Alert(
                id=uuid.uuid4(),
                alert_type="severe weather",
                message_en="WARNING: Heavy rain forecasted for Kamrup Metro and East Khasi Hills for next 24 hours. Possibility of minor landslides on NH-6.",
                message_hi="चेतावनी: कामरूप मेट्रो और ईस्ट खासी हिल्स में अगले 24 घंटों में भारी बारिश का अनुमान। NH-6 पर भूस्खलन की आशंका।",
                message_as="সতৰ্কবাণী: কামৰূপ মেট্ৰ’ আৰু ইষ্ট খাছী হিলচত অনাগত ২৪ ঘণ্টাত ধাৰাসাৰ বৰষুণৰ সম্ভাৱনা। NH-6 ত সৰু ভূমিস্খলনৰ আশা।",
                severity="Warning",
                geom="POINT(91.8 25.9)",
                is_active=True
            )
        ]
        db.add_all(alerts)
        db.commit()

        print("Database seeding completed successfully!")
        
    except Exception as e:
        db.rollback()
        print("An error occurred during seeding:", e)
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
