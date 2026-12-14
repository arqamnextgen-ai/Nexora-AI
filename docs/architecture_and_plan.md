# NEXORA: AI-Powered Logistics & Accessibility Intelligence Platform for the North Eastern Region (NER)

**Official Problem Statement ID:** SIH26002
**Role:** Lead Software Architect & Senior Full-Stack Engineer

---

## 1. Requirement Analysis

Logistics in the North Eastern Region of India face extreme geographical hurdles: landslide-prone mountain passes, monsoonal riverine flooding, isolated districts, and sparse telecommunications infrastructure. NEXORA addresses these bottlenecks with an integrated command-center intelligence approach.

### Key Capabilities:
*   **Command Center & GIS Visualizer**: Centralized district dashboards combined with MapLibre GL mapping layers (routes, blockages, vehicle tracking, weather).
*   **Dynamic Route Planning**: Graphs built with nodes (cities/depots) and edges (highways) where weights adjust in real-time based on weather forecasts, road degradation, and active incident blockages.
*   **AI Disruption Predictor**: An ML model utilizing physical traits (soil type, slope) and environmental factors (rainfall, forecast) to predict road segment failure risks.
*   **Offline-First Reports**: Allowing field officers to cache geo-tagged status reports (incidents + photograph uploads) via IndexedDB when network coverage drops, auto-syncing upon reconnection.
*   **Multilingual Communications**: Localized dispatch alerts in English, Hindi, and structurally prepared for regional languages.
*   **Explainable Assistant**: "Ask NEXORA" tool that reads deterministic network structures to explain dashboard statistics without fabricating coordinates or numbers.

---

## 2. Technical Stack Configuration

*   **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts for analytics, MapLibre GL for high-performance open-source vector map rendering.
*   **Backend**: FastAPI (Python 3.10+), SQLAlchemy + GeoAlchemy2 for spatial ORM mapping, Pydantic for validation, and JWT token authorization.
*   **Database**: PostgreSQL + PostGIS (v15-3.3) for geometry handling, spatial indexing (`GIST`), and network graph storage.
*   **AI/ML**: Scikit-Learn for random forest classifiers, joblib for serialization.
*   **Deployment**: Docker and Docker Compose orchestration.

---

## 3. Database Schema Design (PostGIS Enabled)

### Users Table
*   `id`: UUID (PK)
*   `email`: VARCHAR(255) (Unique, Indexed)
*   `password_hash`: VARCHAR(255)
*   `full_name`: VARCHAR(100)
*   `role`: ENUM ('Admin', 'Control Room Officer', 'Field Officer', 'Logistics Operator')
*   `language_preference`: VARCHAR(5) (Default: 'en')

### Districts Table
*   `id`: SERIAL (PK)
*   `name`: VARCHAR(100) (Unique)
*   `state`: VARCHAR(50) (e.g. 'Sikkim', 'Assam')
*   `geom`: GEOMETRY(Polygon, 4326)
*   `connectivity_score`: FLOAT (Derived dynamically)

### Nodes Table (Vertices)
*   `id`: SERIAL (PK)
*   `name`: VARCHAR(100)
*   `geom`: GEOMETRY(Point, 4326)
*   `is_hub`: BOOLEAN (True if cargo depot/hub)

### Edges Table (Road network links)
*   `id`: SERIAL (PK)
*   `source_node_id`: INT (FK -> Nodes.id)
*   `target_node_id`: INT (FK -> Nodes.id)
*   `geom`: GEOMETRY(LineString, 4326)
*   `road_name`: VARCHAR(100) (e.g., 'NH-37')
*   `base_distance_km`: FLOAT
*   `base_speed_limit`: FLOAT
*   `road_condition`: ENUM ('Excellent', 'Good', 'Fair', 'Poor', 'Severely Damaged')
*   `terrain_difficulty`: FLOAT (1.0 to 5.0)
*   `landslide_history_count`: INT
*   `flood_history_count`: INT
*   `risk_score`: FLOAT (ML output disruption probability)
*   `is_blocked`: BOOLEAN (Default: False)

### Incidents Table
*   `id`: UUID (PK)
*   `reporter_id`: UUID (FK -> Users)
*   `incident_type`: ENUM ('landslide', 'flood', 'road blockage', 'bridge damage', 'accident', 'heavy rainfall', 'other')
*   `severity`: ENUM ('Low', 'Medium', 'High', 'Critical')
*   `description`: TEXT
*   `geom`: GEOMETRY(Point, 4326)
*   `photo_url`: VARCHAR(512) (Uploaded reference path)
*   `status`: ENUM ('Active', 'Under Investigation', 'Resolved')
*   `created_at`: TIMESTAMP WITH TIME ZONE
*   `resolved_at`: TIMESTAMP WITH TIME ZONE

### Vehicles Table
*   `id`: UUID (PK)
*   `license_plate`: VARCHAR(20) (Unique)
*   `operator_name`: VARCHAR(100)
*   `phone_number`: VARCHAR(15)
*   `current_geom`: GEOMETRY(Point, 4326)
*   `speed`: FLOAT (km/h)
*   `status`: ENUM ('Idle', 'EnRoute', 'Delayed', 'Maintenance')
*   `last_ping`: TIMESTAMP WITH TIME ZONE

### Shipments Table
*   `id`: UUID (PK)
*   `cargo_type`: ENUM ('medicines', 'food', 'agricultural produce', 'construction materials', 'other')
*   `quantity_kg`: FLOAT
*   `origin_node_id`: INT (FK -> Nodes.id)
*   `destination_node_id`: INT (FK -> Nodes.id)
*   `vehicle_id`: UUID (FK -> Vehicles.id, Nullable)
*   `status`: ENUM ('Pending', 'In Transit', 'Delayed', 'Delivered')
*   `base_travel_time_mins`: INT
*   `current_eta`: TIMESTAMP WITH TIME ZONE
*   `delay_minutes`: INT
*   `route_path`: JSONB (Array of node/edge steps)

### Alerts Table
*   `id`: UUID (PK)
*   `alert_type`: ENUM ('road blockage', 'high disruption probability', 'delayed shipment', 'inaccessible district', 'severe weather', 'high-risk corridor')
*   `message_en`: TEXT
*   `message_hi`: TEXT
*   `message_as`: TEXT
*   `message_bn`: TEXT
*   `message_mn`: TEXT
*   `severity`: ENUM ('Info', 'Warning', 'Critical')
*   `geom`: GEOMETRY(Point, 4326)
*   `is_active`: BOOLEAN
*   `created_at`: TIMESTAMP WITH TIME ZONE

---

## 4. Implementation Phasing

1.  **Phase 1: Structure & Configuration**: Scaffolding the workspace, configuring Docker files, and verifying Python and JS build settings.
2.  **Phase 2: Database Initialization**: Formulating schema mapping files and running seeding code to establish major North Eastern cities (Guwahati, Shillong, Tezpur, Dibrugarh, Kohima, Imphal, Aizawl, Agartala, Gangtok, Tawang) and connecting highways.
3.  **Phase 3: AI Engine Training**: Simulating a dataset of mountain roadway traits under monsoon conditions to train the risk classifier, creating model binaries.
4.  **Phase 4: Routing & Simulation Logic**: Creating a dynamic network solver. Spawning background coordinate simulation threads to move vehicles across network edges.
5.  **Phase 5: Backend Endpoints**: Writing API controllers (Dashboard indices, route-planning, reporting uploads, multilingual alerts).
6.  **Phase 6: Frontend Pages**: Building the dashboard layout, map canvases, routing COMPARATORS, tracking modules, offline report queue, and multilingual feeds.
7.  **Phase 7: Verification**: Simulating road blocks, verifying automatic alternate route suggestions and notifications, and testing offline-sync.
