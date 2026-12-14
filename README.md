# NEXORA AI — Spatial Logistics & Accessibility Intelligence Platform

**NEXORA AI** is an AI-powered logistics, disruption prediction, and disaster-resilient route intelligence platform built for the **North Eastern Region (NER) of India** (Problem Statement ID: **SIH26002**).

Mountain highways and supply corridors across Assam, Meghalaya, Arunachal Pradesh, Manipur, Nagaland, Mizoram, Tripura, and Sikkim frequently face landslides, monsoon flooding, bridge damage, and sparse network connectivity. NEXORA unifies live GIS command dashboards, a 6-stage multi-agent orchestration pipeline, machine-learning disruption risk scoring, dynamic rerouting, and offline-first field reporting in one full-stack platform.

---

## Key Capabilities

- **6-Stage Multi-Agent Orchestrator** (`backend/app/agents/`): Processes hazard signals through a coordinated pipeline:
  1. `detection_agent` — Normalizes incoming hazard/weather/field signals.
  2. `verification_agent` — Verifies risk factors and scores disruption severity.
  3. `impact_agent` — Evaluates affected road segments, hubs, and shipments.
  4. `route_agent` — Computes alternate safe corridors using dynamic edge weights.
  5. `logistics_agent` — Prioritizes critical cargo (`medicines`, `food`, `agricultural produce`, `construction materials`).
  6. `response_agent` — Generates actionable operational response plans.
- **ML Road Disruption Predictor** (`backend/app/ml/predictor.py`): Uses a Scikit-Learn model (`disruption_model.joblib`) trained on terrain difficulty, historical landslides/floods, road condition, and rainfall telemetry to score highway failure risk.
- **Interactive GIS Command Center** (`frontend/src/components/MapViewer.tsx`): MapLibre GL visualization of NER hubs, road networks, active incidents, weather hazard overlays, and live moving vehicles.
- **Live Telemetry Simulator & Dynamic Routing** (`backend/app/services/simulator.py`, `routing_engine.py`, `ors_service.py`): Background simulation loop updating vehicle positions every 10 seconds, combined with OpenRouteService and graph-based rerouting when corridors are blocked.
- **Weather & Government Alert Integration** (`weather_service.py`, `sachet_connector.py`): Integrates live weather/rainfall telemetry (OpenWeatherMap) and CAP-normalized hazard alerts (NDMA SACHET connector interface with demo feed fallback).
- **Offline-First Field Reporting** (`frontend/src/hooks/useOfflineSync.ts`, `frontend/src/lib/offlineStore.ts`): Field officers can log geo-tagged incidents offline using IndexedDB (`localforage`), automatically syncing when connectivity returns.
- **Ask NEXORA & Voice Assistant** (`AskNexora.tsx`, `VoiceAssistantButton.tsx`, `backend/app/routers/assistant.py`): Conversational and voice-enabled assistant backed by Gemini (with deterministic database-grounded fallback) plus printable incident briefing documents (`IncidentPrintDocument.tsx`).
- **Role-Based Dashboards & Multilingual Alerts**: Dedicated views for `Admin`, `Control Room Officer`, `Field Officer`, `Logistics Operator`, and `User`, with alert support across English (`en`), Hindi (`hi`), and regional NER language fields (`as`, `bn`, `mn`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, MapLibre GL, Recharts, Axios, LocalForage |
| **Backend** | FastAPI (`0.110.0`), Uvicorn, Python 3.10+, Pydantic v2, SQLAlchemy 2.0, GeoAlchemy2 |
| **Database** | PostgreSQL + PostGIS (with automatic local SQLite fallback when PostgreSQL is unreachable) |
| **AI / ML** | Scikit-Learn (`1.4.1`), Joblib, Pandas, NumPy, Gemini API (optional, with rule-based fallback) |
| **External APIs** | OpenWeatherMap (live weather/rainfall), OpenRouteService (road routing), SACHET CAP alert feed |
| **Auth & Infra** | JWT (`python-jose`), Bcrypt (`passlib`), Docker (`backend/Dockerfile`, `frontend/Dockerfile`), Git LFS |

---

## Project Structure

```text
Nexora-AI/
├── app/ml/models/                  # Serialized ML model artifact
├── backend/
│   ├── app/
│   │   ├── agents/                 # 6-agent orchestration pipeline (detection -> response)
│   │   ├── auth/                   # JWT & password security utilities
│   │   ├── connectors/             # SACHET / CAP government alert connector
│   │   ├── ml/                     # Disruption ML predictor & model binary
│   │   ├── routers/                # FastAPI route modules (/api/*)
│   │   ├── services/               # Routing engine, ORS, weather, simulator, notifications
│   │   ├── database.py             # PostgreSQL/PostGIS engine with SQLite fallback
│   │   ├── models.py               # Spatial & relational ORM models
│   │   └── schemas.py              # Pydantic request/response schemas
│   ├── scripts/                    # DB seeding, ML training & E2E verification scripts
│   ├── config.py                   # Pydantic settings loader (.env)
│   ├── main.py                     # FastAPI entrypoint & telemetry simulation loop
│   ├── requirements.txt            # Python dependencies
│   └── Dockerfile
├── docs/
│   └── architecture_and_plan.md    # Architecture & database schema specification
├── frontend/
│   ├── public/                     # Static images & Git LFS demo video (nexora-demo.mp4)
│   ├── src/
│   │   ├── app/                    # Next.js App Router pages & role dashboards
│   │   ├── components/             # MapViewer, AskNexora, VoiceAssistant, Sidebar, etc.
│   │   ├── hooks/                  # useAuth, useOfflineSync
│   │   └── lib/                    # API client, AuthContext, offlineStore, speech, roleRouter
│   ├── package.json
│   └── Dockerfile
├── .env.example                    # Backend environment template
├── .gitattributes                  # Git LFS tracking (*.mp4)
└── .gitignore
```

---

## Getting Started

### 1. Clone the Repository (with Git LFS)

```bash
git lfs install
git clone https://github.com/arqamnextgen-ai/Nexora-AI.git
cd Nexora-AI
```

### 2. Backend Setup (FastAPI)

Create `backend/.env` based on `.env.example`:

```bash
cp .env.example backend/.env
```

Configure optional API keys in `backend/.env` as needed:
- `DATABASE_URL` (optional; falls back automatically to local SQLite `backend/nexora.db` if PostgreSQL is not running)
- `SECRET_KEY`
- `GEMINI_API_KEY` (optional; falls back to deterministic parser if unset)
- `OPENWEATHERMAP_API_KEY`
- `OPENROUTESERVICE_API_KEY`

Install dependencies and start the API server:

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

> On first startup, `backend/main.py` automatically creates tables and seeds the 12 NER hubs/junctions (Guwahati, Shillong, Tawang, Itanagar, Imphal, Kohima, Aizawl, Agartala, Gangtok, Silchar, Tezpur, Dibrugarh), districts, road edges, vehicles, shipments, and demo accounts if the database is empty.
>
> Interactive API documentation is available at `http://localhost:8000/docs`.

### 3. Frontend Setup (Next.js)

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_OPENWEATHER_API_KEY=your_openweather_key_optional
NEXT_PUBLIC_ORS_API_KEY=your_openrouteservice_key_optional
```

Install packages and start the development server:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Overview

All endpoints are mounted under `/api` in `backend/main.py`:

- `/api/health` — Service, database, and connector health checks
- `/api/auth` — Login, registration, and JWT user session endpoints
- `/api/dashboard` — Regional connectivity scores, active corridors, and KPI summaries
- `/api/incidents` — Incident reporting, photo attachments, and status lifecycle
- `/api/routes` — Dynamic hazard-aware route computation and alternate path comparison
- `/api/vehicles` & `/api/shipments` — Fleet tracking, cargo manifests, and ETA updates
- `/api/alerts` & `/api/citizen_reports` — Multilingual hazard alerts and citizen submissions
- `/api/assistant` — Ask NEXORA natural-language intelligence queries
- `/api/simulator` & `/api/weather` — Live simulation controls and weather hazard lookups

---

## Demo Accounts (Seeded for Local Development)

When seeded via `backend/scripts/seed_db.py`, the following development accounts are available:

| Role | Email | Password | Dashboard Route |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@nexora.gov.in` | `nexora_admin_pass` | `/dashboard/admin` |
| **Control Room Officer** | `control@nexora.gov.in` | `nexora_control_pass` | `/dashboard/control-room` |
| **Field Officer** | `field@nexora.gov.in` | `nexora_field_pass` | `/dashboard/field` |
| **Logistics Operator** | `operator@nexora.gov.in` | `nexora_operator_pass` | `/dashboard/logistics` |
| **Public User** | `user@nexora.gov.in` | `nexora_user_pass` | `/dashboard/user` |

> **Security Note:** Change `SECRET_KEY` and seeded credentials before deploying to any public or production environment.
